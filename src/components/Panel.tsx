import type { ReactNode } from "react";

export function Panel({
  title,
  eyebrow,
  action,
  children,
  className = "",
}: {
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border border-line bg-ink-900/80 ${className}`}>
      {(title || eyebrow || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-line-soft px-4 py-3">
          <div className="min-w-0">
            {eyebrow && (
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">{eyebrow}</p>
            )}
            {title && <h2 className="mt-0.5 text-sm font-semibold text-mist-50">{title}</h2>}
          </div>
          {action}
        </header>
      )}
      <div className="px-4 py-4">{children}</div>
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "signal" | "caution" | "alert";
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
    <div className="rounded-lg border border-line bg-ink-850/70 px-3 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
      <p className={`numeric mt-1 text-lg font-semibold ${valueTone}`}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] leading-snug text-mist-500">{hint}</p>}
    </div>
  );
}
