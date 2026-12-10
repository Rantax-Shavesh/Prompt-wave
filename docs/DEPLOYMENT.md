# Deployment

## Current status (Phase 3)

| Environment | URL | Build | Status |
| --- | --- | --- | --- |
| Production | https://sentinel-research-desk-sq7t01.freebuff.site | Phase 2 static demo | Unchanged, published |
| Preview (dev server) | Ask the chat for the current host | Phase 3 full stack | Not a deploy |

Phase 3 is **not** deployed. The instruction was to wait for review, and the production site
still serves the Phase 2 build. Do not read the production URL as the Phase 3 design or as a
live-data build.

## Why production was not replaced

The Phase 3 preview needs the Node server for two things:

1. the NVIDIA NIM proxy, which keeps `Nvida_nim_key` server-side;
2. the official RSS proxy, which avoids browser CORS and enforces the allowlist.

Cloudflare Workers cannot run `server/nimEndpoint.mjs`. A release would need both routes
ported to the Worker with the same guards:

- explicit origin allowlist (`SENTINEL_ALLOWED_ORIGINS`) and same-origin check;
- body limit 48 kB, at most 20 messages, 8,000 chars per message;
- output token cap 1,600;
- 30 requests per minute per client;
- 10-second timeout and 400 kB cap per feed, five-minute cache;
- the feed allowlist limited to RBI, SEBI and NSE, with no redirect to another host.

Only then would the key be added with `sites_setup set_secret`, and only after the user
approves a new release. The current static demo remains safe because it makes no AI call,
shows `Not connected` for feeds and holds no key.

## Static demo build (Phase 2, still live)

```
VITE_SENTINEL_DEMO_ONLY=1 npm run build
```

- `deploy/worker.mjs` serves `dist/` and falls back to `index.html` for client routes.
- Any `/api/` request returns `404 {"error":{"category":"demo", ...}}`.
- No secret, `.env.local`, source map or `server/` code is uploaded.

## Reproduce the Phase 3 preview

```bash
npm ci
SENTINEL_ALLOWED_ORIGINS=https://<preview-host> npm run server   # port 8787
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<preview-host> npm run dev
```

The Vite dev server proxies `/api` to `127.0.0.1:8787`.

## Checks performed in Phase 3

- `npm test` (78 tests, 9 files) and `npm run typecheck` pass.
- Production build with `VITE_SENTINEL_DEMO_ONLY=1` passes.
- Browser: research run, three judge scenarios, custom feed item, evidence filters,
  portfolio stress, refresh and session history at 360×780, 390×844 and 1280×900.
- Browser: 18 route/width pairs show zero horizontal overflow.
- Live feeds: RBI, SEBI and NSE each returned HTTP 200 through the proxy and rendered with
  a retrieval timestamp. The server cache returned `cached: true` on the next request.
- NVIDIA NIM: one controlled call returned HTTP 200 with empty content (reasoning used the
  token budget); a later four-call run returned HTTP 503. No live text is claimed.
