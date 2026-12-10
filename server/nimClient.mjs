// NVIDIA NIM client. Server-side only. Never import this file from frontend code.

const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL = "moonshotai/kimi-k3.1-pro";
const DEFAULT_TIMEOUT_MS = 60_000;

/**
 * The project secret is saved as `Nvida_nim_key` (sic).
 * The canonical name is kept as a fallback so a later rename does not break the app.
 */
const SECRET_NAMES = ["nvidia_nim_key", "Nvida_nim_key"];

export const NIM_MODEL = process.env.NIM_MODEL || DEFAULT_MODEL;
export const NIM_BASE_URL = (process.env.NIM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

export class NimError extends Error {
  constructor(category, message, status = null) {
    super(message);
    this.name = "NimError";
    this.category = category;
    this.status = status;
  }
}

export function hasApiKey() {
  return SECRET_NAMES.some((name) => (process.env[name] || "").trim().length > 0);
}

function getApiKey() {
  for (const name of SECRET_NAMES) {
    const value = (process.env[name] || "").trim();
    if (value) return value;
  }
  throw new NimError("secret", "NVIDIA NIM API key is not set for this runtime.");
}

/** Remove any accidental key echo from text before it leaves this module. */
export function scrub(text) {
  let out = String(text ?? "");
  for (const name of SECRET_NAMES) {
    const value = (process.env[name] || "").trim();
    if (value.length >= 8) out = out.split(value).join("[redacted]");
  }
  return out.replace(/nvapi-[A-Za-z0-9_-]{8,}/g, "[redacted]");
}

function classifyStatus(status) {
  if (status === 401 || status === 403) return "authentication";
  if (status === 404) return "model_or_endpoint";
  if (status === 402) return "billing";
  if (status === 429) return "rate_limit_or_quota";
  if (status >= 500) return "provider";
  return "request";
}

/**
 * One chat completion call.
 * @param {{messages: {role: string, content: string}[], maxTokens?: number,
 *          temperature?: number, stream?: boolean, timeoutMs?: number,
 *          model?: string, signal?: AbortSignal}} opts
 */
export async function chatCompletion(opts) {
  const {
    messages,
    maxTokens = 256,
    temperature = 0.2,
    stream = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    model = NIM_MODEL,
    signal,
  } = opts || {};

  const apiKey = getApiKey();
  const timeout = AbortSignal.timeout(timeoutMs);
  const composedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  const body = { model, messages, max_tokens: maxTokens, temperature, stream };

  let response;
  try {
    response = await fetch(`${NIM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: stream ? "text/event-stream" : "application/json",
      },
      body: JSON.stringify(body),
      signal: composedSignal,
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    throw new NimError(
      "network",
      timedOut ? "Request to NVIDIA NIM timed out." : "Could not reach NVIDIA NIM.",
    );
  }

  if (!response.ok) {
    let detail = "";
    try {
      const text = await response.text();
      detail = scrub(text).slice(0, 300);
    } catch {
      detail = "";
    }
    // Provider detail stays in the server log. The browser gets a short,
    // stable message, so a raw provider payload is never shown or stored.
    console.error(`[nim] upstream ${response.status} ${scrub(detail).slice(0, 200)}`);
    const label =
      response.status === 429
        ? "rate limited"
        : response.status === 401 || response.status === 403
          ? "access refused"
          : response.status >= 500
            ? "service unavailable"
            : "request rejected";
    throw new NimError(
      classifyStatus(response.status),
      `NVIDIA NIM returned HTTP ${response.status} (${label}).`,
      response.status,
    );
  }

  if (stream) {
    return { stream: response.body, model, status: response.status };
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new NimError("provider", "NVIDIA NIM returned a response that is not valid JSON.", response.status);
  }

  return {
    status: response.status,
    model: payload?.model || model,
    content: payload?.choices?.[0]?.message?.content ?? "",
    finishReason: payload?.choices?.[0]?.finish_reason ?? null,
    usage: payload?.usage ?? null,
  };
}

/** Reads the response as SSE text chunks. Server-side only. */
export async function* streamChunks(stream) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        for (const line of part.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const data = trimmed.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (delta) yield delta;
          } catch {
            // Ignore malformed keep-alive frames.
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
