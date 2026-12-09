import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
}: {
  eyebrow: string;
  title: string;
  description: string;
  meta?: ReactNode;
}) {
  return (
    <header className="border-b border-line-soft pb-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-signal/80">{eyebrow}</p>
      <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-tight text-mist-50 sm:text-2xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-mist-300">{description}</p>
      {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
    </header>
  );
}
