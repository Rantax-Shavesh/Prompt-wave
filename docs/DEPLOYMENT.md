# Deployment

**Live application:** https://sentinel-research-desk-sq7t01.freebuff.site

- Platform: Cloudflare Workers, via the Sites deploy (static assets + one Worker).
- Site id: `9c7440c5-f9ec-4e5f-b5fe-9f85c242948d`
- Preview URL: https://sentinel-research-desk-sq7t01-preview.freebuff.site
- Environment: production published, preview available.

## What is deployed

A static, deterministic demo build:

```
VITE_SENTINEL_DEMO_ONLY=1 npm run build
```

- `deploy/worker.mjs` serves `dist/` and falls back to `index.html` for client routes.
- Any `/api/` request returns `404 {"error":{"category":"demo", ...}}`.
- No secret, no `.env.local`, no source map and no `server/` code is uploaded.
- `DEMO_ONLY` stops the browser from calling `/api/nim/chat` at all, so no broken
  request appears in the console and no fake model result is possible.

## Why the AI endpoint is not on this host

Cloudflare Workers cannot run the Node HTTP server in `server/nimEndpoint.mjs`. Porting it
would mean re-implementing the origin guard, body cap, message cap, token cap and rate
limit in a second place, with the live key in a new secret. That was not done, because the
risk was not justified for a competition build and the brief says not to expose the key.
The full stack still runs locally (`npm run dev` + `npm run server`).

## Reproduce the deploy

```bash
npm ci
VITE_SENTINEL_DEMO_ONLY=1 npm run build
# deploy deploy/manifest.json with the Sites tool
```

## Post-deploy checks performed

- `/`, `/research`, `/evidence`, `/portfolio`, `/about` return 200 HTML (deep links work).
- `/api/nim/chat` returns 404 with the demo error body.
- A full research run on the production URL shows `Simulated fallback · rules only`,
  `Model calls 0` and `Deterministic demo build`.
- No request to `/api/` from the page; no console errors; no horizontal overflow at
  360, 390 and 1280 px.
- The three judge scenarios on the production URL give 59→48, 67→67 (refused) and
  67→67 (quarantined).
- The built bundle contains no key material (`grep` for `nvapi-`, `Nvida_nim_key`,
  `NVIDIA_NIM_KEY` found nothing).
