import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-line-soft pb-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-signal/90">{eyebrow}</p>
          <h1 className="font-display mt-1.5 text-[28px] leading-[1.15] text-mist-50 sm:text-[32px]">{title}</h1>
          {description && <p className="mt-2 text-[13px] leading-relaxed text-mist-400 sm:text-[14px]">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">{meta}</div>}
    </header>
  );
}
