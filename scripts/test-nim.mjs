// One minimal connectivity test against NVIDIA NIM. Makes exactly one chat completion call.
import { NimError, NIM_BASE_URL, NIM_MODEL, chatCompletion, hasApiKey } from "../server/nimClient.mjs";

const report = {
  provider: "NVIDIA NIM",
  baseUrl: NIM_BASE_URL,
  request: {
    model: NIM_MODEL,
    stream: false,
    max_tokens: 24,
    messages: [{ role: "user", content: "Reply with the single word: ready" }],
  },
};

if (!hasApiKey()) {
  report.result = { connected: false, errorCategory: "secret", message: "No NVIDIA NIM key in this runtime." };
  console.log(JSON.stringify(report, null, 2));
  process.exit(2);
}

const startedAt = Date.now();
try {
  const response = await chatCompletion({
    messages: report.request.messages,
    maxTokens: report.request.max_tokens,
    temperature: 0,
    stream: false,
  });
  report.result = {
    connected: true,
    httpStatus: response.status,
    model: response.model,
    reply: response.content,
    finishReason: response.finishReason,
    usage: response.usage,
    latencyMs: Date.now() - startedAt,
  };
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.result = {
    connected: false,
    errorCategory: error instanceof NimError ? error.category : "unknown",
    httpStatus: error instanceof NimError ? error.status : null,
    message: error instanceof NimError ? error.message : "Unexpected failure.",
    latencyMs: Date.now() - startedAt,
  };
  console.log(JSON.stringify(report, null, 2));
  process.exit(1);
}
