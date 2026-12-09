import { Link } from "react-router-dom";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label="SENTINEL desk home">
      <span className="relative grid size-8 place-items-center rounded-md border border-signal/30 bg-signal/10">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
          <path d="M6 16.5 12 6l6 10.5" stroke="#34d399" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="19" r="1.4" fill="#f5b544" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-mono text-[13px] font-semibold tracking-[0.2em] text-mist-50">SENTINEL</span>
        {!compact && (
          <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-mist-500">
            Research &amp; Evidence Desk
          </span>
        )}
      </span>
    </Link>
  );
}
