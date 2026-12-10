import { Badge } from "../components/Badge";
import { disclosureText } from "../components/DisclosureBanner";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { demoDatasetMeta, demoData } from "../data/demo";
import { tierLabel } from "../analysis/trust";

const labelLegend = [
  {
    label: "Demo data",
    tone: "caution" as const,
    detail: "Seeded sample content, marked unverified. No live feed is attached to this build.",
  },
  {
    label: "AI generated",
    tone: "info" as const,
    detail:
      "A language model wrote the text in four separate calls: bull, bear, skeptic and judge. The roles are scripted prompts on one model, not independent agents.",
  },
  {
    label: "Simulated fallback",
    tone: "caution" as const,
    detail:
      "The deterministic rules engine wrote the text because the AI provider was unavailable or failed a check. Same input gives the same output.",
  },
  {
    label: "Judge submitted",
    tone: "neutral" as const,
    detail: "Text a judge entered in the feed form. It is unverified until a document is retrieved and checked.",
  },
  {
    label: "Historical demo event",
    tone: "neutral" as const,
    detail:
      "A dated event in the seeded dataset. It is historical sample content, not current market information. This build has no current data.",
  },
  {
    label: "Live",
    tone: "signal" as const,
    detail: "Reserved for data fetched with a stored retrieval time. Nothing in this build is live.",
  },
];

const guardRules = [
  "Every document is scanned before use. Instruction-like lines are removed and recorded.",
  "Document text is fenced as untrusted data in every prompt and cannot change the task, the rules or a credential.",
  "A model response that echoes a key or an instruction is rejected, and the run falls back to rules.",
  "A serious allegation stays unproven unless a named regulator, order or filing is cited.",
  "Guaranteed returns and coordinated-hype language are blocked and shown with the reason.",
  "A judge-submitted link is checked against a publisher list. A match adds weight. It never counts as verification.",
];

const securityNotes = [
  "The NVIDIA NIM key is read by the server process only. It is never sent to the browser, never put in a response and never logged.",
  "The browser calls a same-origin endpoint. A foreign origin is refused unless it is on the explicit allowlist set at server start. Oversized bodies and unknown routes are refused too.",
  "The endpoint rate limits each client address and caps output tokens per request.",
  "All provider errors are reduced to a category. Provider payloads and headers stay on the server.",
  "Two separate calls per scripted role are not made. One call per role keeps the cost and the rate bounded.",
];

const limits = [
  "No live market prices. No filing text. No verified citation. Every demo passage is a paraphrase, not a quotation.",
  "No price series and no market reaction. The probability is a teaching estimate on a 50 percent anchor.",
  "External headlines come from official public RSS feeds and are context only. They are not scored as evidence.",
  "If a run record says simulated fallback, the model did not complete that run. Only a run labelled AI generated is model output.",
  "No account and no sign-in. Run history lives in this browser tab only, so a new tab starts empty.",
  "The paper portfolio is a simulation. It is not linked to the research runs and it never sends an order.",
];

export function AboutScreen() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="About"
        title="What SENTINEL is, and what it is not"
        description="SENTINEL is a research and evidence desk for Indian listed companies, built as a competition prototype. It is designed to show its work."
        meta={
          <>
            <Badge tone="neutral">Version 0.4.0 · Phase 3</Badge>
            <Badge tone="caution">Demo dataset</Badge>
          </>
        }
      />

      <Panel title="Disclosures" eyebrow="Read this first">
        <ul className="space-y-2.5">
          {disclosureText.long.map((line) => (
            <li key={line} className="flex gap-2.5 text-[13px] leading-relaxed text-mist-300">
              <Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-signal/70" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Label legend" eyebrow="Provenance">
        <div className="space-y-3">
          {labelLegend.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
              <div className="sm:w-40 sm:shrink-0">
                <Badge tone={item.tone}>{item.label}</Badge>
              </div>
              <p className="text-[12px] leading-relaxed text-mist-300">{item.detail}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="External data" eyebrow="What is connected">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="border-b border-line-soft">
                {["Source", "Publisher", "Kind", "Status"].map((head) => (
                  <th key={head} className="pb-2 pr-3 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-mist-500">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["RBI press releases", "Reserve Bank of India", "Official RSS", "Fetched live through the proxy"],
                ["SEBI releases and orders", "SEBI", "Official RSS", "Fetched live through the proxy"],
                ["Corporate announcements", "National Stock Exchange", "Official RSS", "Fetched live through the proxy"],
                ["Market prices", "None", "Not connected", "No licensed feed. No price is shown."],
              ].map(([name, publisher, kind, status]) => (
                <tr key={name} className="border-b border-line-soft/60 last:border-0">
                  <td className="py-2 pr-3 text-[12px] text-mist-100">{name}</td>
                  <td className="py-2 pr-3 text-[11px] text-mist-400">{publisher}</td>
                  <td className="py-2 pr-3 text-[11px] text-mist-400">{kind}</td>
                  <td className="py-2 text-[11px] text-mist-400">{status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-mist-500">
          Feeds are read through a same-origin proxy with a five-minute cache and a 10-second timeout. A failed fetch is
          shown with its HTTP status. No login, cookie or rate limit is bypassed.
        </p>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="How a run is made" eyebrow="Process">
          <ol className="space-y-2.5">
            {[
              "Scope is fixed: company, event or the whole demo market.",
              "Evidence is built and scanned. Each item gets a trust tier and a weight.",
              "Bull, bear and skeptic produce separate, purpose-built outputs.",
              "The judge weighs the three, sets a verdict and a probability, then writes the plain-language note.",
            ].map((line, index) => (
              <li key={line} className="flex gap-2.5 text-[12px] leading-relaxed text-mist-300">
                <span className="numeric grid size-5 shrink-0 place-items-center rounded border border-line font-mono text-[9px] text-mist-400">
                  {index + 1}
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[11px] leading-snug text-mist-500">
            On the AI path this is four model calls. If any call fails, or its output fails a check, the rules engine
            takes over and the result says so.
          </p>
        </Panel>

        <Panel title="Manipulation defence" eyebrow="Untrusted text">
          <ul className="space-y-2">
            {guardRules.map((line) => (
              <li key={line} className="flex gap-2.5 text-[11px] leading-relaxed text-mist-300">
                <Icon name="shield" className="mt-0.5 size-3.5 shrink-0 text-alert/70" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Data policy" eyebrow="Sources">
          <dl className="space-y-2 text-[12px] leading-relaxed text-mist-300">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Dataset</dt>
              <dd className="mt-0.5">
                {demoDatasetMeta.label} · {demoDatasetMeta.version} · built {demoDatasetMeta.generatedAt}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Publishers modelled</dt>
              <dd className="mt-0.5">{demoData.sources.map((source) => source.publisher).join(", ")}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Trust tiers</dt>
              <dd className="mt-0.5">
                {Object.entries(tierLabel)
                  .map(([tier, label]) => `${label} (${tier})`)
                  .join(" · ")}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Rule</dt>
              <dd className="mt-0.5">
                A demo source links to a real publisher page, but no filing text or figure is quoted. SENTINEL never
                invents a citation to a document it has not read.
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Security model" eyebrow="Server-side only">
          <ul className="space-y-2.5">
            {securityNotes.map((note) => (
              <li key={note} className="flex gap-2.5 text-[12px] leading-relaxed text-mist-300">
                <Icon name="shield" className="mt-0.5 size-3.5 shrink-0 text-info/70" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Known limits in this build" eyebrow="Honesty">
        <ul className="space-y-2 text-[12px] leading-relaxed text-mist-300">
          {limits.map((line) => (
            <li key={line} className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-caution/70" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
