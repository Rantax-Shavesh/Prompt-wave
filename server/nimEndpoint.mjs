// Protected server-side endpoint for NVIDIA NIM.
// The browser calls /api/nim/chat on this server. The API key stays here.

import { createServer } from "node:http";
import { NimError, chatCompletion, hasApiKey, streamChunks } from "./nimClient.mjs";
import { SourceError, loadSource } from "./sourceProxy.mjs";

const PORT = Number(process.env.PORT || 8787);
const MAX_BODY_BYTES = 48 * 1024;
const MAX_MESSAGES = 20;
// The configured model is a reasoning model. A small cap is spent on reasoning
// tokens before any content is produced, so the ceiling is higher than a plain
// chat model needs. One AI run still uses four bounded calls.
const MAX_REQUESTED_TOKENS = 1600;
const ALLOWED_ROLES = new Set(["system", "user", "assistant"]);
const WINDOW_MS = 60_000;
// One research run on the AI path uses 4 calls (bull, bear, skeptic, judge).
// The cap still bounds a client, and a rerun inside one minute stays possible.
const MAX_REQUESTS_PER_WINDOW = 30;

const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) ?? { count: 0, start: now };
  if (now - entry.start > WINDOW_MS) {
    entry.count = 0;
    entry.start = now;
  }
  entry.count += 1;
  hits.set(ip, entry);
  return entry.count > MAX_REQUESTS_PER_WINDOW;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

/**
 * Explicit origin allowlist for a trusted proxy or preview host.
 * Nothing is allowed by default: the list must be set at start time.
 */
const ALLOWED_ORIGINS = new Set(
  String(process.env.SENTINEL_ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
);

/** Same-origin guard: reject a browser request that a foreign page started. */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser client (same trust boundary as this server).
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (ALLOWED_ORIGINS.has(origin) || ALLOWED_ORIGINS.has(parsed.host)) return true;
  // A proxy may rewrite Host. Compare the origin with every forwarded host value.
  const hosts = [req.headers.host, req.headers["x-forwarded-host"]]
    .filter(Boolean)
    .flatMap((value) => String(value).split(","))
    .map((value) => value.trim());
  return hosts.includes(parsed.host);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new NimError("request", "Request body is too large.", 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", () => reject(new NimError("request", "Could not read the request body.")));
  });
}

function validateMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) {
    throw new NimError("request", `messages must be an array of 1 to ${MAX_MESSAGES} items.`, 400);
  }
  return raw.map((item) => {
    if (!item || typeof item !== "object") throw new NimError("request", "Each message must be an object.", 400);
    const role = String(item.role || "");
    const content = String(item.content ?? "");
    if (!ALLOWED_ROLES.has(role)) throw new NimError("request", "Message role is not allowed.", 400);
    if (!content.trim() || content.length > 8000) throw new NimError("request", "Message content is empty or too long.", 400);
    return { role, content };
  });
}

async function handleChat(req, res) {
  if (!sameOrigin(req)) {
    return sendJson(res, 403, { error: { category: "origin", message: "Cross-origin requests are blocked." } });
  }
  if (!String(req.headers["content-type"] || "").includes("application/json")) {
    return sendJson(res, 415, { error: { category: "request", message: "Use Content-Type: application/json." } });
  }
  if (!hasApiKey()) {
    return sendJson(res, 503, { error: { category: "secret", message: "AI provider is not configured on this server." } });
  }
  const ip = req.socket.remoteAddress || "unknown";
  if (rateLimited(ip)) {
    return sendJson(res, 429, { error: { category: "rate_limit", message: "Too many requests. Try again in a minute." } });
  }

  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (error) {
    if (error instanceof NimError) return sendJson(res, error.status || 400, { error: { category: error.category, message: error.message } });
    return sendJson(res, 400, { error: { category: "request", message: "Body is not valid JSON." } });
  }

  try {
    const messages = validateMessages(body?.messages);
    const requested = Number(body?.maxTokens ?? 400);
    const maxTokens = Math.min(Math.max(Number.isFinite(requested) ? Math.trunc(requested) : 400, 16), MAX_REQUESTED_TOKENS);
    const wantsStream = body?.stream === true;

    const result = await chatCompletion({ messages, maxTokens, stream: wantsStream });

    if (wantsStream) {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store",
        Connection: "keep-alive",
      });
      for await (const delta of streamChunks(result.stream)) {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    return sendJson(res, 200, {
      model: result.model,
      content: result.content,
      finishReason: result.finishReason,
      usage: result.usage,
    });
  } catch (error) {
    const category = error instanceof NimError ? error.category : "provider";
    const message = error instanceof NimError ? error.message : "The AI provider request failed.";
    const status = error instanceof NimError && error.category === "request" ? 400 : 502;
    // Logs stay server-side. They contain category and status only.
    console.error(`[nim] ${category}`, error instanceof NimError ? error.status ?? "" : "");
    return sendJson(res, status, { error: { category, message } });
  }
}

async function handleSource(req, res, id) {
  if (!sameOrigin(req)) {
    return sendJson(res, 403, { error: { category: "origin", message: "Cross-origin requests are blocked." } });
  }
  const ip = req.socket.remoteAddress || "unknown";
  if (rateLimited(ip)) {
    return sendJson(res, 429, { error: { category: "rate_limit", message: "Too many requests. Try again in a minute." } });
  }
  try {
    const payload = await loadSource(id);
    return sendJson(res, 200, payload);
  } catch (error) {
    const code = error instanceof SourceError ? error.code : "server";
    const status = error instanceof SourceError ? error.status : 502;
    const message = error instanceof SourceError ? error.message : "The source proxy failed.";
    const httpStatus = error instanceof SourceError ? error.httpStatus : null;
    console.error(`[source] ${id} ${code} ${httpStatus ?? ""}`);
    return sendJson(res, status, { error: { category: "source", code, message, httpStatus } });
  }
}

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  const sourceMatch = url.pathname.match(/^\/api\/sources\/([a-z]+)$/);
  if (sourceMatch) {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return sendJson(res, 405, { error: { category: "request", message: "Use GET." } });
    }
    void handleSource(req, res, sourceMatch[1]);
    return;
  }

  if (url.pathname === "/api/nim/health") {
    return sendJson(res, 200, { configured: hasApiKey(), provider: "nvidia-nim" });
  }
  if (url.pathname === "/api/sources") {
    return sendJson(res, 200, { feeds: ["rbi", "sebi", "nse"], cacheSeconds: 300 });
  }
  if (url.pathname !== "/api/nim/chat") {
    return sendJson(res, 404, { error: { category: "request", message: "Not found." } });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: { category: "request", message: "Use POST." } });
  }
  return handleChat(req, res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[nim] endpoint ready on 0.0.0.0:${PORT} (key configured: ${hasApiKey()})`);
});
