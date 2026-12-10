import { useState } from "react";
import { checkSourceUrl } from "../../analysis/manipulation";
import { judgeScenarios } from "../../analysis/scenarios";
import { demoCompanies } from "../../data/demo/companies";
import { useResearch } from "../../state/ResearchStore";
import type { FeedItem, FeedStatus } from "../../types/research";
import { Badge } from "../Badge";
import { Icon } from "../Icon";
import { Panel } from "../Panel";
import { Button, Field, Select, TextArea, TextInput } from "../ui";

const statuses: { value: FeedStatus; label: string; hint: string }[] = [
  { value: "regulator_release", label: "Regulator release", hint: "Checked against a regulator domain only" },
  { value: "exchange_filing", label: "Exchange filing", hint: "Checked against an exchange domain only" },
  { value: "company_release", label: "Company release", hint: "Issuer material, still unverified" },
  { value: "news_report", label: "News report", hint: "Low weight, never treated as a fact" },
  { value: "analyst_opinion", label: "Analyst opinion", hint: "Opinion weight only" },
  { value: "social_rumour", label: "Social post / rumour", hint: "Recorded, refused, zero weight" },
];

const defaultForm = {
  companyId: "co-demo-energy",
  title: "",
  content: "",
  sourceUrl: "",
  sourceName: "",
  status: "news_report" as FeedStatus,
  direction: "negative" as FeedItem["direction"],
};

function claimFrom(content: string, title: string): string {
  const first = content.trim().split(/(?<=[.!?])\s/)[0] ?? "";
  const claim = first.length > 0 ? first : title;
  return claim.length > 180 ? `${claim.slice(0, 177)}…` : claim;
}

export function FeedComposer() {
  const { judgeFeed, runScenario, addFeed, removeFeed, clearFeed, run, busy } = useResearch();
  const [form, setForm] = useState(defaultForm);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const title = form.title.trim();
    const content = form.content.trim();
    const url = checkSourceUrl(form.sourceUrl);

    if (title.length < 8) return setError("Give the item a title of at least 8 characters.");
    if (content.length < 20) return setError("Add at least 20 characters of content.");
    if (!url.ok) return setError(url.note);

    const item: FeedItem = {
      id: `judge-custom-${Date.now().toString(36)}`,
      eventId: null,
      companyId: form.companyId,
      date: new Date().toISOString().slice(0, 10),
      title,
      content,
      sourceName: form.sourceName.trim() || url.knownPublisher || url.host || "Judge submission",
      sourceUrl: form.sourceUrl.trim(),
      status: form.status,
      origin: "judge",
      direction: form.direction,
      category: "sector",
      claimIds: [],
      claimText: claimFrom(content, title),
    };

    setError(null);
    addFeed(item);
    await run(
      { question: "Does this new item change the case, and why?", companyId: form.companyId, eventId: null },
      [...judgeFeed.filter((entry) => entry.id !== item.id), item],
    );
    setForm((current) => ({ ...current, title: "", content: "", sourceUrl: "", sourceName: "" }));
  };

  return (
    <Panel title="Judge tools" eyebrow="Live event injection" action={<Badge tone="info">3 test cases</Badge>}>
      <p className="text-[12px] leading-relaxed text-mist-300">
        Each test case loads a feed item and reruns the analysis. The result shows what changed, what was refused and
        why. Nothing submitted here is trusted on arrival.
      </p>

      <ol className="mt-3 divide-y divide-line-soft">
        {judgeScenarios.map((scenario, index) => (
          <li key={scenario.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
            <div className="flex min-w-0 gap-3">
              <span className="numeric mt-0.5 font-mono text-[10px] text-mist-600">0{index + 1}</span>
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-mist-100">{scenario.label.replace(/^\d+ · /, "")}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-mist-500">{scenario.expectation}</p>
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => void runScenario(scenario.item)} disabled={busy} className="shrink-0">
              {busy ? "…" : "Run"}
            </Button>
          </li>
        ))}
      </ol>

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-[13px] font-semibold text-mist-50">Add your own feed item</p>
        <p className="mt-0.5 text-[11px] text-mist-500">
          The guard scans the text first. The first sentence becomes the claim under review.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Company">
            <Select value={form.companyId} onChange={(event) => setForm({ ...form, companyId: event.target.value })}>
              {demoCompanies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Title" hint="8+ chars">
            <TextInput
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="What does the item announce?"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Content" hint="20+ chars">
              <TextArea
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
                placeholder="Paste the text. SENTINEL treats it as untrusted data."
                className="min-h-[96px]"
              />
            </Field>
          </div>

          <Field label="Source URL">
            <TextInput
              value={form.sourceUrl}
              onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
              placeholder="https://…"
              inputMode="url"
            />
          </Field>

          <Field label="Source name" hint="optional">
            <TextInput
              value={form.sourceName}
              onChange={(event) => setForm({ ...form, sourceName: event.target.value })}
              placeholder="Publisher"
            />
          </Field>

          <Field label="Declared status">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value as FeedStatus })}
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Direction for the case">
            <Select
              value={form.direction}
              onChange={(event) => setForm({ ...form, direction: event.target.value as FeedItem["direction"] })}
            >
              <option value="negative">Negative</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="unclear">Unclear</option>
            </Select>
          </Field>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-mist-500">
          {statuses.find((status) => status.value === form.status)?.hint}. A status is a declaration, not a check.
        </p>

        {error && (
          <p role="alert" className="mt-2 text-[12px] text-alert">
            {error}
          </p>
        )}

        <Button variant="primary" onClick={() => void submit()} disabled={busy} className="mt-3 w-full sm:w-auto">
          <Icon name="check" className="size-4" />
          {busy ? "Running…" : "Add item and rerun"}
        </Button>
      </div>

      {judgeFeed.length > 0 && (
        <div className="mt-4 border-t border-line-soft pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">Pending judge items</p>
            <button type="button" onClick={clearFeed} className="text-[11px] text-mist-400 underline hover:text-mist-100">
              Clear all
            </button>
          </div>
          <ul className="mt-2 space-y-1.5">
            {judgeFeed.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 text-[11px] leading-snug text-mist-300">
                <span className="min-w-0">{item.title}</span>
                <button type="button" onClick={() => removeFeed(item.id)} className="shrink-0 text-[11px] text-mist-500 underline hover:text-mist-100">
                  remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
