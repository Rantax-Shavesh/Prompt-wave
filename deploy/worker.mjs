/**
 * Static build worker for Sites.
 *
 * The published build is the deterministic demo. It has no server, no AI
 * provider and no secret. Any /api request is refused here so a stale client
 * can never reach a real endpoint by accident.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return new Response(
        JSON.stringify({
          error: {
            category: "demo",
            message: "This build is a static demo. No AI endpoint is connected.",
          },
        }),
        { status: 404, headers: { "Content-Type": "application/json; charset=utf-8" } },
      );
    }

    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || request.method !== "GET") return response;

    // Single-page app fallback for client-side routes.
    const indexUrl = new URL("/index.html", url);
    return env.ASSETS.fetch(new Request(indexUrl, { headers: request.headers }));
  },
};
