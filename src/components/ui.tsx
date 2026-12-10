import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45";

const variants: Record<Variant, string> = {
  primary: "bg-mist-50 text-ink-950 hover:bg-white",
  secondary: "border border-line bg-ink-800 text-mist-100 hover:border-mist-600 hover:bg-ink-750",
  ghost: "text-mist-300 hover:bg-ink-800 hover:text-mist-50",
  danger: "border border-alert/40 bg-alert/10 text-alert hover:bg-alert/15",
};

const sizes = {
  sm: "h-8 px-3 text-[12px]",
  md: "h-10 px-4",
  lg: "h-11 px-5",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof sizes }) {
  return (
    <button type="button" className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Chip({
  active,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`h-8 shrink-0 rounded-md border px-3 text-[12px] font-medium transition-colors ${
        active
          ? "border-mist-500/60 bg-mist-100 text-ink-950"
          : "border-line bg-transparent text-mist-300 hover:border-mist-600 hover:text-mist-100"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-line bg-ink-850 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-8 rounded-md px-3 text-[12px] font-medium transition-colors ${
            value === option.value ? "bg-ink-700 text-mist-50" : "text-mist-400 hover:text-mist-100"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const controlClass =
  "w-full rounded-lg border border-line bg-ink-850 px-3 text-[13px] text-mist-100 outline-none transition-colors placeholder:text-mist-600 focus:border-signal/70";

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${controlClass} h-10 ${props.className ?? ""}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${controlClass} py-2.5 ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} h-10 ${props.className ?? ""}`} />;
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-mist-300">{label}</span>
        {hint ? <span className="text-[11px] text-mist-600">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-4 py-6">
      <p className="text-[13px] font-medium text-mist-200">{title}</p>
      {children ? <div className="mt-1 text-[12px] leading-relaxed text-mist-400">{children}</div> : null}
    </div>
  );
}

export function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <p className="text-[12px] text-mist-400">{label}</p>
      <div className="space-y-1.5" aria-hidden="true">
        {[92, 74, 84].map((width) => (
          <div key={width} className="h-2 animate-pulse rounded bg-ink-750" style={{ width: `${width}%` }} />
        ))}
      </div>
    </div>
  );
}
