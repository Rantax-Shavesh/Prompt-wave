import type { ReactNode } from "react";

export function Panel({
  title,
  eyebrow,
  action,
  children,
  className = "",
  flush = false,
}: {
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={`overflow-hidden rounded-xl border border-line-soft bg-ink-900 ${className}`}>
      {(title || eyebrow || action) && (
        <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h2 className="mt-1 text-[15px] font-semibold leading-snug text-mist-50">{title}</h2>}
          </div>
          {action && <div className="shrink-0 pt-0.5">{action}</div>}
        </header>
      )}
      <div className={flush ? "" : "px-4 pb-4 pt-2 sm:px-5 sm:pb-5"}>{children}</div>
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  className = "",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "signal" | "caution" | "alert";
  className?: string;
}) {
  const valueTone =
    tone === "signal"
      ? "text-signal"
      : tone === "caution"
        ? "text-caution"
        : tone === "alert"
          ? "text-alert"
          : "text-mist-50";
  return (
    <div className={`rounded-lg border border-line-soft bg-ink-850 px-3.5 py-3 ${className}`}>
      <p className="eyebrow">{label}</p>
      <p className={`numeric mt-1.5 text-[19px] font-semibold leading-none tracking-tight ${valueTone}`}>{value}</p>
      {hint && <p className="mt-1.5 text-[11px] leading-snug text-mist-500">{hint}</p>}
    </div>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line-soft py-2 last:border-0">
      <dt className="text-[12px] text-mist-400">{label}</dt>
      <dd className="text-right text-[12px] font-medium text-mist-100">{children}</dd>
    </div>
  );
}
