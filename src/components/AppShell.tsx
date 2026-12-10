import { NavLink, Outlet } from "react-router-dom";
import { primaryNav, secondaryNav } from "../navigation";
import { DEMO_ONLY } from "../config";
import { Badge } from "./Badge";
import { Brand } from "./Brand";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { Icon } from "./Icon";

function railClass(isActive: boolean) {
  return [
    "group relative flex items-center gap-2.5 rounded-md py-2 pl-3 pr-2 text-[13px] transition-colors",
    isActive ? "bg-ink-850 text-mist-50" : "text-mist-400 hover:bg-ink-850/60 hover:text-mist-100",
  ].join(" ");
}

export function AppShell() {
  return (
    <div className="min-h-dvh bg-ink-950">
      <div className="mx-auto flex w-full max-w-[1320px]">
        <aside className="sticky top-0 hidden h-dvh w-[228px] shrink-0 flex-col border-r border-line-soft px-4 py-5 md:flex">
          <Brand />
          <nav className="mt-8" aria-label="Primary">
            <p className="eyebrow mb-2 pl-3">Workspace</p>
            <div className="space-y-0.5">
              {primaryNav.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => railClass(isActive)}>
                  {({ isActive }) => (
                    <>
                      <span
                        className={`absolute inset-y-1.5 left-0 w-0.5 rounded-full ${isActive ? "bg-signal" : "bg-transparent"}`}
                        aria-hidden="true"
                      />
                      <Icon name={item.icon} className={`size-4 ${isActive ? "text-signal" : "text-mist-500"}`} />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>
          <nav className="mt-6 border-t border-line-soft pt-4" aria-label="Secondary">
            <p className="eyebrow mb-2 pl-3">Reference</p>
            {secondaryNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => railClass(isActive)}>
                <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full" aria-hidden="true" />
                <Icon name={item.icon} className="size-4 text-mist-500" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-3 border-t border-line-soft pt-4">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="caution">Demo data</Badge>
              {DEMO_ONLY && <Badge tone="neutral">No AI calls</Badge>}
            </div>
            <p className="text-[11px] leading-relaxed text-mist-500">
              Educational research prototype. No real trading. No personalised advice.
            </p>
            <p className="font-mono text-[10px] text-mist-600">v0.4.0 · phase 3</p>
          </div>
        </aside>

        <div className="flex min-h-dvh w-full min-w-0 flex-col">
          <header className="safe-top sticky top-0 z-20 border-b border-line-soft bg-ink-950/95 backdrop-blur md:hidden">
            <div className="flex items-center justify-between px-4 py-2.5">
              <Brand />
              <div className="flex items-center gap-2">
                <Badge tone="caution">Demo</Badge>
                <NavLink
                  to="/about"
                  className="grid size-9 place-items-center rounded-lg border border-line text-mist-300"
                  aria-label="About and disclosures"
                >
                  <Icon name="info" className="size-4" />
                </NavLink>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-12 md:pt-7">
            <div className="mx-auto w-full max-w-[1080px]">
              <AppErrorBoundary>
                <Outlet />
              </AppErrorBoundary>
            </div>
          </main>

          <footer className="hidden border-t border-line-soft px-8 py-3 md:block">
            <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-600">
                SENTINEL · research prototype · no orders · no personalised advice
              </p>
              <p className="font-mono text-[10px] text-mist-600">India · demo dataset v2</p>
            </div>
          </footer>
        </div>
      </div>

      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink-900/98 backdrop-blur md:hidden"
        aria-label="Primary"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1.5 pt-1">
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-md py-1 text-[10px] font-medium ${
                  isActive ? "text-mist-50" : "text-mist-500"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute inset-x-3 top-0 h-0.5 rounded-full ${isActive ? "bg-signal" : "bg-transparent"}`}
                    aria-hidden="true"
                  />
                  <Icon name={item.icon} className={`size-[18px] ${isActive ? "text-signal" : ""}`} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
