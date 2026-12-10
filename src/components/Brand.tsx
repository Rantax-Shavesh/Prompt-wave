import { Link } from "react-router-dom";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label="SENTINEL desk home">
      <span className="grid size-7 place-items-center rounded-md bg-mist-50">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
          <path d="M5 17.5 12 5.5l7 12" stroke="#0A0F14" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="19.5" r="1.3" fill="#0A0F14" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block text-[13px] font-semibold tracking-[0.14em] text-mist-50">SENTINEL</span>
        {!compact && (
          <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">
            Research &amp; Evidence
          </span>
        )}
      </span>
    </Link>
  );
}
