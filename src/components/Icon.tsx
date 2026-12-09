type IconName = "grid" | "chart" | "scales" | "doc" | "wallet" | "info" | "shield" | "spark" | "alert" | "check" | "arrow";

const paths: Record<IconName, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  scales: "M12 4v16M6 8h12M4 8l-2 6h4zM20 8l-2 6h4z",
  doc: "M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h6",
  wallet: "M3 8h18v11H3zM3 8l2-4h12l2 4M16 13h3",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5v.5",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  spark: "M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8z",
  alert: "M12 3l9 17H3zM12 9v5M12 17v.5",
  check: "M4 12.5l5 5L20 6.5",
  arrow: "M5 12h14M13 6l6 6-6 6",
};

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export type { IconName };
