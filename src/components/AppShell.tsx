import { NavLink, Outlet } from "react-router-dom";
import { primaryNav, secondaryNav } from "../navigation";
import { Badge } from "./Badge";
import { Brand } from "./Brand";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { Icon } from "./Icon";

function navLinkClass(isActive: boolean, variant: "rail" | "bar") {
  if (variant === "rail") {
    return [
      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors",
      isActive
        ? "bg-signal/10 text-signal"
        : "text-mist-300 hover:bg-ink-800 hover:text-mist-100",
    ].join(" ");
  }
  return [
    "flex flex-1 flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium",
    isActive ? "text-signal" : "text-mist-500",
  ].join(" ");
}

export function AppShell() {
  return (
    <div className="relative min-h-dvh bg-ink-950">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 grid-noise" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-7xl">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between border-r border-line-soft px-4 py-5 md:flex">
          <div>
            <Brand />
            <nav className="mt-7 space-y-1" aria-label="Primary">
              {primaryNav.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => navLinkClass(isActive, "rail")}>
                  <Icon name={item.icon} className="size-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <nav className="mt-6 space-y-1 border-t border-line-soft pt-4" aria-label="Secondary">
              {secondaryNav.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => navLinkClass(isActive, "rail")}>
                  <Icon name={item.icon} className="size-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="space-y-2">
            <Badge tone="caution">Demo mode</Badge>
            <p className="text-[11px] leading-snug text-mist-500">
              Educational prototype. No real trading. No investment advice.
            </p>
            <p className="font-mono text-[10px] text-mist-600">v0.3.0 · phase 2</p>
          </div>
        </aside>

        <div className="flex min-h-dvh w-full min-w-0 flex-col">
          <header className="safe-top sticky top-0 z-20 border-b border-line-soft bg-ink-950/90 backdrop-blur md:hidden">
            <div className="flex items-center justify-between px-4 py-3">
              <Brand />
              <div className="flex items-center gap-2">
                <Badge tone="caution">Demo</Badge>
                <NavLink
                  to="/about"
                  className="grid size-8 place-items-center rounded-md border border-line text-mist-300"
                  aria-label="About and disclosures"
                >
                  <Icon name="info" className="size-4" />
                </NavLink>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-7">
            <AppErrorBoundary>
              <Outlet />
            </AppErrorBoundary>
          </main>

          <footer className="hidden border-t border-line-soft px-8 py-3 md:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-600">
              SENTINEL · educational research prototype · no orders · no personalised advice
            </p>
          </footer>
        </div>
      </div>

      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink-900/95 backdrop-blur md:hidden"
        aria-label="Primary"
      >
        <div className="mx-auto flex max-w-lg items-stretch gap-1 px-2 pt-1.5">
          {primaryNav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => navLinkClass(isActive, "bar")}>
              <Icon name={item.icon} className="size-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
