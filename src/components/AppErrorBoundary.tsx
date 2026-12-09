import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Last line of defence. A provider or render failure shows a calm panel,
 * never a blank screen. The message carries no provider detail or secret.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Server and client logs must never include credentials. Name only.
    console.error("SENTINEL UI error:", error.name, info.componentStack?.split("\n")[1]?.trim() ?? "");
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-lg border border-alert/30 bg-alert/[0.06] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-alert">Recovered window</p>
          <h1 className="mt-1 text-lg font-semibold text-mist-50">This view stopped safely.</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-mist-300">
            SENTINEL caught an interface error. No analysis ran, no order was sent and no credential was shown.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-md border border-line bg-ink-800 px-3 py-2 text-[12px] font-medium text-mist-100"
          >
            Reload the desk
          </button>
        </div>
      </div>
    );
  }
}
