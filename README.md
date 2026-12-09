# SENTINEL — AI Research & Evidence Desk

An educational research prototype for Indian publicly listed companies. It studies
evidence, explicit probability and how conclusions are reached.

**This is not investment advice and it never places a real trade.** Every market
figure in this build is seeded demo data.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4
- Vitest for unit tests
- Node server module for the NVIDIA NIM call (server-side key only)

## Run locally

```bash
npm install
npm run dev        # app on http://localhost:3001
npm run server     # optional: NVIDIA NIM endpoint on http://localhost:8787
npm run build      # typecheck + production build
npm test           # unit tests
```

The app works without the endpoint. In that case the deterministic rules engine
runs and every result carries the "Simulated fallback" label.

## Configuration

The NVIDIA NIM key is read from the project secret `Nvida_nim_key` on the server.
There is no `.env` file in this repository and no key in the source.

Optional variables, server-side only:

| Name | Default | Purpose |
| --- | --- | --- |
| `NIM_MODEL` | `moonshotai/kimi-k3.1-pro` | Model id sent to NVIDIA NIM |
| `NIM_BASE_URL` | `https://integrate.api.nvidia.com/v1` | API base url |
| `PORT` | `8787` | Port of the Node endpoint |

## Safety rules in this repository

1. The browser never receives the AI key.
2. Demo data is labelled demo data, everywhere.
3. AI output and simulated fallback output use different, visible labels.
4. The four analyst roles are scripted prompts on one model. They are not independent agents.
5. The paper portfolio is a simulation. No order is ever sent.
6. A provider failure falls back to rules. It never crashes the desk.

## Phase status

Phase 0 (foundation) is complete: shell, navigation, domain types, schema
validators, demo dataset, provider layer, disclosures and tests. Market
intelligence, debate, evidence desk and portfolio screens are scaffolded and
start in later phases.
