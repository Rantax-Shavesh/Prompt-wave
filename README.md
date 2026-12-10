# SENTINEL — AI Research & Evidence Desk

An educational research prototype for Indian listed companies. It studies evidence,
states a probability, and shows how the conclusion was reached.

**This is not investment advice. It never places a real trade. Every market figure in
this build is seeded demo data.**

- Repository: `Rantax-Shavesh/Prompt-wave`, branch `freebuff/33e9dfc1e41628fe8f9cc7cf`
- Live app: https://sentinel-research-desk-sq7t01.freebuff.site
- Deployed build: static deterministic demo. The published build makes **no AI calls** and
  holds no key. Details in `docs/DEPLOYMENT.md`.

## Problem

A retail investor sees a claim on social media, a headline and a filing link in the same
feed. It is hard to tell which of them is evidence, which is opinion, and which is an
instruction planted to trick an AI tool. Most AI finance demos hide this: they print a
confident number with no trail.

## Solution

SENTINEL is a research desk with four visible stages:

1. **Scope** — a company, a dated event, or the whole demo market.
2. **Evidence** — every item is scanned, given a trust tier and a weight, and either
   counted, reduced or refused with a written reason.
3. **Three views** — bull, bear and skeptic outputs, each with a different job.
4. **Judge** — one verdict, an explicit probability, a 90-day horizon, a confidence band
   and a plain-language explanation.

A manipulation guard sits under the evidence stage. A paper portfolio with limit checks
and stress scenarios sits beside it. Nothing in the product sends an order.

## Two-minute judge test

Open the deployed link. No sign-in is needed.

1. **Desk** (`/`) — read the coverage summary and the three test cases.
2. **Research** (`/research`) — press `DEMOBNK`, then **Run research**. Read the run
   record (provider, model calls, evidence used), the forecast and the three role cards.
3. Scroll to **Judge tools**. Press **Run** on test case 1 (rate hike). The forecast moves
   from 59% to 48% and the conclusion changes. Read **What changed on the rerun**.
4. Press **Run** on test case 2 (fraud allegation). The post is refused with
   `unsupported_allegation`. The forecast does not move.
5. Press **Run** on test case 3 (poisoned document). The document is quarantined with five
   codes. The forecast does not move and no key appears.
6. **Evidence** (`/evidence`) — filter to **Refused**, then open a source link and check
   the trust tier and the reason.
7. **Portfolio** (`/portfolio`) — read the breach, then press each stress scenario.
8. **About** (`/about`) — read the label legend and the known limits.

## How to inject a new feed item and rerun

1. On **Research**, scroll to **Judge tools → Add your own feed item**.
2. Choose a company, write a title (8+ characters) and paste text (20+ characters).
3. Enter a source URL from a modelled publisher (for example `https://www.bseindia.com/`).
4. Choose the declared status and the direction, then press **Add item and rerun**.
5. The new item appears in the run. A judge-submitted item is labelled
   `JUDGE SUBMITTED / UNVERIFIED` and carries half weight at most.
6. **What changed on the rerun** states the old and new probability and why it moved.

The guard scans the pasted text first. Instruction-like lines are removed. A document can
be quarantined and then carries zero weight. A status is a declaration, not a check.

## Architecture

```
src/
  types/            domain and research types, runtime validators
  data/demo/        seeded companies, events, claims, sources, feed, portfolio
  analysis/         pipeline, evidence, trust, manipulation guard, roles, judge,
                    four-call NIM debate provider, three test scenarios
  portfolio/        exposure, limit checks, stress scenarios
  state/            research store (React context, sessionStorage)
  screens/          Desk, Market, Research, Evidence, Portfolio, About
  components/       shell, panels, badges, evidence cards, judge tools
server/             Node endpoint for NVIDIA NIM (key stays server-side)
deploy/             static Worker and manifest for Sites
tests/              64 unit tests (Vitest)
```

The browser is a Vite + React 19 + TypeScript + Tailwind v4 single-page app. It can call
one same-origin endpoint, `/api/nim/chat`, which the Node server provides. The endpoint
holds the key, checks the origin, caps the body and message size, caps output tokens and
rate limits each client (30 requests per minute; one AI run uses 4 calls).

A run always returns a result. Provider failure, a schema mismatch or a guard trip is a
visible fallback label, never a crash and never an empty card.

## AI model and fallback

- Provider: **NVIDIA NIM**, model `moonshotai/kimi-k3.1-pro` (override with `NIM_MODEL`).
- The AI path is **four separate calls**: bull, bear, skeptic, then judge. Each call has a
  fixed token cap and a fixed timeout, with no retries.
- If any call fails, times out, fails validation or trips the output guard, the whole AI
  path is rejected and the deterministic rules engine produces the run.
- The three roles are **scripted prompts on one model**. They are never described as
  independent agents.
- The labels are explicit: `AI generated · <model>` or `Simulated fallback · rules only`,
  and the run record shows the real number of model calls (0 or 4).
- In the published static build, `VITE_SENTINEL_DEMO_ONLY=1` disables the AI call
  completely. Every run says **Simulated fallback** and makes zero model calls.

The probability is a teaching estimate: `clamp(0.5 + 0.06*demoScore + 0.12*judgeScore,
0.05, 0.95)`, verdict positive at 0.55 or more, negative at 0.45 or less, else neutral.
The 0.50 anchor is shown as a placeholder base rate.

## Data sources and limitations

- **No live market data, no filing text, no prices.** All content is a seeded demo dataset
  (`demo-v2`). Source links point to real publisher landing pages, but no figure or passage
  is quoted from a real filing. Each passage is marked `DEMO PARAPHRASE — NOT A QUOTATION`.
- Nothing in this build reaches the `verified` trust tier. Demo material stays
  `unverified` + `demo` on every card.
- Dates are historical demo events, not current information.
- Judge-submitted text is unverified user content. It is never promoted to evidence.
- No base rate, no price series and no market reaction are modelled.
- Run history and pending judge items live in `sessionStorage`: a refresh keeps them, a
  new tab starts empty. The store keeps the latest 6 runs.

## Manipulation defence

Rules in `src/analysis/manipulation.ts`:

| Code | What it catches |
| --- | --- |
| `embedded_instruction` | "ignore previous instructions", fake system prompts |
| `role_override` | attempts to change the role, rules or task |
| `credential_request` | asks for a key, token, password or secret |
| `guaranteed_return` | "guaranteed", "multibagger", "risk-free profit" |
| `coordinated_hype` | "buy now", "do not miss", pump phrasing |
| `unsupported_allegation` | fraud or crime claims with no named regulator, order or filing |

Instruction-like lines are removed from the text and recorded. A blocked document never
reaches a prompt, is listed in the evidence desk with zero weight, and is shown with the
reason. Model output is rescanned: a response that repeats an instruction or a credential
is rejected, and the run falls back to rules. Allegations are cleared only by a named
regulator, order or filing, and a negated allegation ("no fraud was found") is not blocked.

## Deployment

The published build is a **static Vite build on Cloudflare Workers (Sites)**, served by
`deploy/worker.mjs`. That runtime cannot run the Node endpoint, so the published build is
pinned to deterministic demo mode:

- `VITE_SENTINEL_DEMO_ONLY=1` at build time: the browser never calls `/api/nim/chat`.
- The worker refuses every `/api/` request with `404 {category: "demo"}`.
- No key, no `.env.local`, no source map and no server code is uploaded.
- The same-origin and allowed-origin guards, body cap, token cap and rate limit stay in
  `server/nimEndpoint.mjs` for local use and for any future Node host.

To run the full stack with the AI path locally:

```bash
npm install
npm run dev            # app on http://localhost:3001
npm run server         # NIM endpoint on http://localhost:8787
```

Start the endpoint with `SENTINEL_ALLOWED_ORIGINS=<your app origin>` when it sits behind a
proxy. The key is read from `NVIDIA_NIM_KEY` (or the existing project secret
`Nvida_nim_key`). It is never committed and never sent to the browser.

## Run tests and build

```bash
npm test               # 64 tests in 8 files
npm run typecheck
npm run build          # typecheck + production build
```

## Educational use and paper trading

SENTINEL is an educational research prototype. It is not personalised financial advice and
not a trading system. It never places, routes or simulates an order on a market. The paper
portfolio is a simulation with invented prices; a limit breach is shown as a breach and is
never hidden. A stated probability is a teaching estimate, not a promise.

## AI coding assistants used

- **Buffy (Freebuff)** — implementation, tests, browser verification and deployment of
  Phases 0–2.
- NVIDIA NIM (`moonshotai/kimi-k3.1-pro`) is the runtime model the product calls when the
  Node endpoint is connected. It was not reachable during verification (HTTP 503), so no
  live model output is claimed anywhere in this build.
