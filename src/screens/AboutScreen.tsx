import { Badge } from "../components/Badge";
import { disclosureText } from "../components/DisclosureBanner";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { demoDatasetMeta, demoData } from "../data/demo";

const labelLegend = [
  {
    label: "Demo data",
    tone: "caution" as const,
    detail: "Seeded sample content, marked unverified. No live feed is attached to this build.",
  },
  {
    label: "AI generated",
    tone: "info" as const,
    detail: "A language model wrote the text. The four roles are scripted prompts on one model, not independent agents.",
  },
  {
    label: "Simulated fallback",
    tone: "caution" as const,
    detail: "The deterministic rules engine wrote the text because the AI provider was unavailable. Same input gives the same output.",
  },
  {
    label: "Live",
    tone: "signal" as const,
    detail: "Reserved for data fetched with a stored retrieval time. Nothing in this build is live.",
  },
];

const securityNotes = [
  "The NVIDIA NIM key is read by the server process only. It is never sent to the browser, never put in a response and never logged.",
  "The browser calls a same-origin endpoint. Cross-origin requests, oversized bodies and unknown routes are refused.",
  "The endpoint rate limits each client address and caps output tokens per request.",
  "All provider errors are reduced to a category. Provider payloads and headers stay on the server.",
  "No secret is written to a file in this repository.",
];

export function AboutScreen() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="About"
        title="What SENTINEL is, and what it is not"
        description="SENTINEL is a research and evidence desk for Indian listed companies, built as a competition prototype. It is designed to show its work."
        meta={<Badge tone="neutral">Version 0.1.0 · Phase 0</Badge>}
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
              <div className="sm:w-44 sm:shrink-0">
                <Badge tone={item.tone}>{item.label}</Badge>
              </div>
              <p className="text-[12px] leading-relaxed text-mist-300">{item.detail}</p>
            </div>
          ))}
        </div>
      </Panel>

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
          <li>No live market data. No filing text. No verified citation.</li>
          <li>No analysis screen yet. The provider layer and contracts exist; the UI lands in later phases.</li>
          <li>The AI provider may be overloaded. The desk then shows simulated fallback output, clearly labelled.</li>
          <li>No account, no stored portfolio and no sign-in in Phase 0.</li>
        </ul>
      </Panel>
    </div>
  );
}
