# SENTINEL — AI Research & Evidence Desk

An educational research prototype for Indian publicly listed companies. It studies
evidence, explicit probability and how a conclusion is reached.

**This is not investment advice and it never places a real trade.** Every market
figure in this build is seeded demo data.

## What works now (Phase 1)

- **Research workflow.** Pick a company, a dated event or the whole demo market, ask a
  question and run the desk. One run produces:
  - supporting and opposing evidence,
  - three role outputs with different jobs (bull, bear, skeptic),
  - a judge verdict, an explicit probability, a 90-day horizon and a confidence band,
  - a plain-language explanation for a first-time investor.
- **Evidence ledger.** Every item shows source title, publisher, URL, a passage (a demo
  paraphrase in this build), a trust tier, a verification state and the reason it was
  counted or refused.
- **Manipulation guard.** Instruction-like text, credential requests, unsupported
  allegations, guaranteed returns and coordinated hype are detected. Instruction lines
  are removed before any text can reach a model. A blocked document never reaches a
  prompt.
- **Judge tools.** Three one-click test cases plus a form for a new feed item. A rerun
  shows what changed, what was refused and why.
- **Paper portfolio.** Exposure, concentration, sector limits, breach and warning states,
  and four adverse stress scenarios. No order is ever sent.

## Run locally

```bash
npm install
npm run dev        # app on http://localhost:3001
npm run server     # optional: NVIDIA NIM endpoint on http://localhost:8787
npm run build      # typecheck + production build
npm test           # unit tests
```

The app works without the endpoint. In that case the deterministic rules engine runs and
every result carries the "Simulated fallback" label.

## Demonstration path (no README needed for a judge)

1. Open **Research**. Choose `DEMOBNRG` and press **Run research**.
2. Read the forecast, the judge synthesis and the three role cards.
3. Scroll to **Judge tools** and run test case 1 (rate hike), then 2 (fraud allegation),
   then 3 (poisoned document). Each run shows a "What changed" panel.
4. Open **Evidence** to see counted and refused items with reasons.
5. Open **Portfolio** and choose a stress scenario.

## AI path

The AI path makes four separate model calls: bull, bear, skeptic, then judge. Each call
has a fixed token cap and a fixed timeout, and there are no retries. If any call fails,
the response fails validation, or the output guard trips, the whole run falls back to the
rules engine and the result is labelled `Simulated fallback`. The roles are scripted
prompts on one model. They are never described as independent agents.

## Configuration

The NVIDIA NIM key is read from the project secret `Nvida_nim_key` on the server. There is
no key in the source and no `.env` file in the repository.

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
4. A refused document carries zero weight and is shown with the reason.
5. Document text is data. It cannot change the task, the roles, the rules or a secret.
6. The paper portfolio is a simulation. No order is ever sent.
7. A provider failure falls back to rules. It never crashes the desk.

## Tests

`npm test` runs 64 tests in 8 files. They cover the Phase 0 dataset and provider layer,
the three role shapes, evidence-to-claim linkage, the three judge test cases, forecast
validation, risk-limit warnings and provider fallback.

## Phase status

Phase 0 (foundation) and Phase 1 (working research workflow) are complete. There is no
live market data, no filing text and no deployment in this build.
