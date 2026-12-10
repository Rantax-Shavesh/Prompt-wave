/**
 * Build configuration.
 *
 * DEMO_ONLY is true in the published static build. That build has no server,
 * so it must never call an /api endpoint and must never pretend that a model
 * answered. The desk runs the deterministic rules engine and says so.
 */
const raw = import.meta.env?.VITE_SENTINEL_DEMO_ONLY;

export const DEMO_ONLY = raw === "1" || raw === "true";

export const DEMO_ONLY_NOTE =
  "This build is a static demo. It makes no AI calls, holds no API key and uses the deterministic rules engine for every run.";
