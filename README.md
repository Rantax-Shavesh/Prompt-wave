# SENTINEL — AI Research & Evidence Desk

An educational research prototype for Indian listed companies. It studies evidence,
states a probability, and shows how the conclusion was reached.

**This is not investment advice. It never places a real trade. Every price and company
figure in this build is seeded demo data.**

- Repository: `Rantax-Shavesh/Prompt-wave`, branch `freebuff/33e9dfc1e41628fe8f9cc7cf`
- Phase 3 preview (dev server over the Node endpoint): ask the chat for the current
  preview link. The production site still serves the Phase 2 build until review.

## Problem

A retail investor sees a claim on social media, a headline and a filing link in the same
feed. It is hard to tell which is evidence, which is opinion, and which is an instruction
planted to trick an AI tool. Most finance demos hide this: they print a confident number
with no trail.

## Solution

SENTINEL is a research desk with four visible stages:

1. **Scope** — a company, a dated event, or the whole demo market.
2. **Evidence** — every item is scanned, given a trust tier and a weight, and either
   counted, reduced or refused with a written reason.
3. **Three views** — bull, bear and skeptic outputs, each with a different job.
4. **Judge** — one verdict, an explicit probability, a 90-day horizon, a confidence band
   and a plain-language explanation.

Official public feeds add market context. A manipulation guard protects the evidence stage.
A paper portfolio with limit checks and stress scenarios sits beside it. No order is ever
sent.

## Design

The interface was rebuilt in Phase 3 as a restrained institutional research terminal:

- **Typography** — a serif display face for page titles and the verdict number; a system
  sans for text; tabular numerals for every quantity. No decorative fonts.
- **Palette** — deep slate canvas, warm off-white text, one verdigris accent for signal,
  muted amber and clay for caution. No gradients, no glow, no fake tickers.
- **Hierarchy** — the research screen answers five questions in order: what is happening,
  what the evidence says, where the analysts disagree, what the forecast is and how
  uncertain it is, and which risks or manipulation warnings exist.
- **Charts** — a probability scale with the neutral band and base rate marked, a two-sided
  evidence weight bar, a self-confidence spread for the three analysts, and limit meters.
  All are SVG/HTML from real run data. None is decorative.
- **States** — loading, error, empty and success states on every screen; visible focus
  rings; touch targets of at least 32 px, and 48 px in the mobile tab bar.
- **Mobile** — a five-tab bar with a top rule on the active tab, a compact header, and
  single-column cards that keep numbers readable at 360 px.

## Two-minute judge test

Open the preview link. No sign-in is needed.

1. **Desk** — read the latest run, the four stages and the external feed status.
2. **Research** — press `DEMOBNK`, then **Run research**. Read the verdict card: the
   probability, the neutral band, the horizon and the drivers.
3. Scroll to **What the evidence says** and **Where the analysts disagree**.
4. Scroll to **Judge tools**. Press **Run** on test case 1 (rate hike). The forecast moves
   from 59% to 48% and the conclusion changes. Read **What changed on the rerun**.
5. Press **Run** on test case 2 (fraud allegation). The post is refused with
   `unsupported_allegation`. The forecast does not move.
6. Press **Run** on test case 3 (poisoned document). The document is quarantined with five
   codes. The forecast does not move and no key appears.
7. **Evidence** — filter to **Refused**, then open a source and read the tier and reason.
8. **Portfolio** — read the breach, then press each stress scenario.
9. **Market** — read the three official feeds, their retrieval times and any failure.
10. **About** — read the label legend, the external-data table and the known limits.

## How to inject a new feed item and rerun

1. On **Research**, scroll to **Judge tools → Add your own feed item**.
2. Choose a company, write a title (8+ characters) and paste text (20+ characters).
3. Enter a source URL from a modelled publisher (for example `https://www.bseindia.com/`).
4. Choose the declared status and direction, then press **Add item and rerun**.
5. The new item appears as `JUDGE SUBMITTED / UNVERIFIED` and carries half weight at most.
6. **What changed on the rerun** states the old and new probability and why it moved.

The guard scans the pasted text first. Instruction-like lines are removed. A document can
be quarantined and then carries zero weight. A status is a declaration, not a check.

## Architecture

```
src/
  types/            domain and research types, runtime validators
  data/demo/        seeded companies, events, claims, sources, feed, portfolio
  data/live/        official RSS definitions, parser, failure mapping
  analysis/         pipeline, evidence, trust, manipulation guard, roles, judge,
                    four-call NIM debate provider, three test scenarios
  portfolio/        exposure, limit checks, stress scenarios
  state/            research store and live-source store (React context, sessionStorage)
  screens/          Desk, Market, Research, Evidence, Portfolio, About
  components/       shell, panels, charts, badges, evidence cards, judge tools
server/             Node endpoint: NVIDIA NIM proxy, RSS source proxy
deploy/             static Worker and manifest for Sites
tests/              unit tests (Vitest)
```

The browser is a Vite + React 19 + TypeScript + Tailwind v4 single-page app. It calls one
same-origin server with two routes: `/api/nim/chat` for the model and `/api/sources/:id`
for the official feeds. Both routes check the origin, cap the body, rate limit each client
and keep every secret on the server.

A run always returns a result. Provider failure, a schema mismatch or a guard trip is a
visible fallback label, never a crash and never an empty card.

## External data (what is real)

| Source | Document | Access | What the app shows |
| --- | --- | --- | --- |
| Reserve Bank of India | `rbi.org.in/pressreleases_rss.xml` | Public RSS, no key | Headline, link, publisher date, retrieval time |
| SEBI | `sebi.gov.in/sebirss.xml` | Public RSS, no key | Headline, link, publisher date, retrieval time |
| National Stock Exchange | `nsearchives.nseindia.com/content/RSS/Online_announcements.xml` | Public RSS, no key | Headline, link, publisher date, retrieval time |

Rules for this layer:

- Only these three addresses are allowlisted. The proxy cannot fetch any other host.
- A five-minute server cache bounds repeated requests. The UI shows `Live`, `Cached`,
  `Failed <status>` or `Not connected`, plus the exact retrieval time.
- An HTTP 403, 429, timeout, network error or unreadable document becomes a visible error
  with its code. No content is invented and no failure is cached.
- Headlines are context only. They are **not** scored as evidence and never change a
  research run. Each feed card says so.
- There is **no live price feed**. No licensed market-data source is connected, so no price
  is shown anywhere. Do not read a headline as a quote.

No authentication, cookie, rate limit or access control is bypassed.

## AI model and fallback

- Provider: **NVIDIA NIM**, model `moonshotai/kimi-k3.1-pro` (override with `NIM_MODEL`).
- The AI path is **four separate calls**: bull, bear, skeptic, then judge.
- If any call fails, times out, returns no usable content or trips the output guard, the
  whole AI path is rejected and the deterministic rules engine produces the run.
- The three roles are **scripted prompts on one model**. They are never described as
  independent agents.
- Labels are explicit: `AI generated · <model>` or `Simulated fallback`, and the run record
  shows the real number of model calls (0 or 4).

Phase 3 finding: one controlled completion returned **HTTP 200** from the configured model,
but the content was empty because the reasoning pass used the whole token budget
(`reasoning_tokens` filled `max_tokens`). A later four-call run returned **HTTP 503
(overloaded)**. Caps were raised and a two-minute cooldown was added after a failure, so a
saturated provider cannot stall the desk. No live model text is claimed in this build.

The probability is a teaching estimate:
`clamp(0.5 + 0.06*demoScore + 0.12*judgeScore, 0.05, 0.95)`; verdict positive at 0.55 or
more, negative at 0.45 or less, else neutral. The 0.50 anchor is shown as a placeholder.

## Manipulation defence

| Code | What it catches |
| --- | --- |
| `embedded_instruction` | "ignore previous instructions", fake system prompts |
| `role_override` | attempts to change the role, rules or task |
| `credential_request` | asks for a key, token, password or secret |
| `guaranteed_return` | "guaranteed", "multibagger", "risk-free profit" |
| `coordinated_hype` | "buy now", "do not miss", pump phrasing |
| `unsupported_allegation` | fraud or crime claims with no named regulator, order or filing |

Instruction-like lines are removed and recorded. A blocked document never reaches a prompt,
is listed with zero weight and a reason, and cannot change the task or a secret. Model output
is rescanned; a response that repeats an instruction or a credential is rejected. A negated
allegation ("no fraud was found") is not blocked.

## Run locally

```bash
npm install
npm run dev        # app on http://localhost:3001
npm run server     # NIM endpoint and feed proxy on http://localhost:8787
npm run build      # typecheck + production build
npm test           # unit tests
```

Start the endpoint with `SENTINEL_ALLOWED_ORIGINS=<app origin>` when it sits behind a proxy.
The key is read from `NVIDIA_NIM_KEY` or the existing project secret `Nvida_nim_key`. It is
never committed, never logged and never sent to the browser.

The static demo build (`VITE_SENTINEL_DEMO_ONLY=1`) makes no AI call and shows
`Not connected` for feeds. It needs no server and holds no key.

## Data sources and limitations

- **No live market data, no filing text, no prices.** All company content is a seeded demo
  dataset. Source links point to real publisher landing pages, but no figure or passage is
  quoted from a real filing. Each passage is marked `DEMO PARAPHRASE — NOT A QUOTATION`.
- Nothing in this build reaches the `verified` trust tier. Demo material stays `unverified`
  + `demo` on every card.
- Dates in the demo dataset are historical sample events, not current information.
- Judge-submitted text is unverified user content. It is never promoted to evidence.
- Run history and pending judge items live in `sessionStorage`: a refresh keeps them, a new
  tab starts empty. The store keeps the latest 6 runs.
- External feeds are read live but are **not** parsed into claims, companies or prices.

## Deployment

The published production site still serves the Phase 2 static demo and was **not** replaced
in Phase 3, by instruction. The Phase 3 preview runs the full stack (app + Node endpoint) on
the chat preview host. See `docs/DEPLOYMENT.md` for what is deployed and what a future
release must change.

## Tests

```bash
npm test        # 78 tests in 9 files
npm run typecheck
VITE_SENTINEL_DEMO_ONLY=1 npm run build
```

Coverage: Phase 0 dataset and provider layer, the three role shapes, evidence-to-claim
linkage, the three judge cases, forecast validation, risk limits, provider fallback, RSS
parsing, feed failure mapping and the source proxy (cache, 403, 429, timeout).

## Educational use and paper trading

SENTINEL is an educational research prototype. It is not personalised financial advice and
not a trading system. It never places, routes or simulates an order on a market. The paper
portfolio is a simulation with invented prices; a breach is shown as a breach. A stated
probability is a teaching estimate, not a promise.

## AI coding assistants used

- **Buffy (Freebuff)** — implementation, tests, browser verification and deployment.
- NVIDIA NIM (`moonshotai/kimi-k3.1-pro`) is the runtime model the product calls when the
  Node endpoint is connected. No live model text is claimed in this build (see above).

## Screenshots

- Research (mobile): `docs/screens/p3-research-mobile.png`
- Research (desktop): `docs/screens/p3-research-desktop.png`
- Analyst disagreement: `docs/screens/p3-disagreement-mobile.png`
- Analyst views: `docs/screens/p3-roles-mobile.png`
- Manipulation guard: `docs/screens/p3-guard-mobile.png`
- Evidence desk: `docs/screens/p3-evidence-mobile.png`
- Portfolio: `docs/screens/p3-portfolio-mobile.png`
- Market and live feeds: `docs/screens/p3-market-mobile.png`
- Desk: `docs/screens/p3-desk-mobile.png`
