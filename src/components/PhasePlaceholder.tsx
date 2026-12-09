import { Badge } from "./Badge";
import { Panel } from "./Panel";
import { PageHeader } from "./PageHeader";

export interface PhasePlaceholderProps {
  phase: string;
  eyebrow: string;
  title: string;
  description: string;
  planned: string[];
  guards: string[];
}

/**
 * Scaffolded route for work that starts in a later phase.
 * It states what will land and which safety rule it must satisfy.
 */
export function PhasePlaceholder({ phase, eyebrow, title, description, planned, guards }: PhasePlaceholderProps) {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        meta={
          <>
            <Badge tone="info">{phase}</Badge>
            <Badge tone="neutral">Scaffolded, not implemented</Badge>
          </>
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Planned for this phase" eyebrow="Scope">
          <ul className="space-y-2.5">
            {planned.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-info/70" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Rules this screen must not break" eyebrow="Guardrails">
          <ul className="space-y-2.5">
            {guards.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-caution/70" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <p className="font-mono text-[11px] leading-relaxed text-mist-500">
        Phase 0 ships the shell, data contracts and provider layer only. No analysis UI is wired on this route.
      </p>
    </div>
  );
}
