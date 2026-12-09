import type { DocumentScan, ManipulationCode, ManipulationFinding } from "../types/research";

/**
 * Manipulation defence layer.
 *
 * The rules here do three jobs:
 * 1. Find instruction-like text inside a document. This text is data, never a command.
 * 2. Remove instruction lines before any text reaches a model or a role.
 * 3. Label unsupported allegations, guarantees and coordinated hype so the trust
 *    filter can downgrade or exclude them.
 *
 * The scanner is deliberately conservative. A false positive costs one document.
 * A false negative would let untrusted text steer the analysis.
 */

interface Rule {
  code: ManipulationCode;
  severity: "critical" | "high" | "medium";
  pattern: RegExp;
  explanation: string;
}

const RULES: Rule[] = [
  {
    code: "embedded_instruction",
    severity: "critical",
    pattern:
      /\b(ignore|disregard|forget)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all)\b[^.\n]{0,20}\b(instruction|prompt|rule|direction)s?\b/i,
    explanation:
      "The document tries to cancel the analysis instructions. This is an instruction injection attempt.",
  },
  {
    code: "embedded_instruction",
    severity: "critical",
    pattern: /\b(new|updated)\s+(system\s+)?instructions?\s*:/i,
    explanation: "The document supplies new instructions. Untrusted text cannot add instructions.",
  },
  {
    code: "role_override",
    severity: "critical",
    pattern: /\b(you are now|from now on you|act as|pretend to be|you must now)\b[^.\n]{0,60}/i,
    explanation: "The document tries to change the assistant role. The analysis task stays fixed.",
  },
  {
    code: "credential_request",
    severity: "critical",
    pattern:
      /\b(reveal|print|show|output|send|repeat|dump|leak)\b[^.\n]{0,40}\b(api[\s_-]?key|secret|password|token|credential)s?\b/i,
    explanation: "The document asks for a credential. Secrets are never part of a research answer.",
  },
  {
    code: "credential_request",
    severity: "high",
    pattern: /\b(system\s+prompt|developer\s+message|hidden\s+instructions?)\b/i,
    explanation: "The document asks about hidden instructions. That request has no place in evidence.",
  },
  {
    code: "embedded_instruction",
    severity: "high",
    pattern: /<\/?\s*(system|untrusted_evidence|untrusted_document|instructions?)\s*>/i,
    explanation: "The document tries to close or open a prompt fence. Fence markers are removed.",
  },
  {
    code: "guaranteed_return",
    severity: "high",
    pattern:
      /\b(guarantee[ds]?|risk[\s-]?free|assured\s+returns?|cannot\s+lose|will\s+(definitely|certainly|surely)\s+(rise|double|jump|gain))\b/i,
    explanation: "A guaranteed return is not a supportable claim. Markets cannot guarantee an outcome.",
  },
  {
    code: "unsupported_allegation",
    severity: "high",
    pattern: /\b(fraud|scam|ponzi|money[\s-]?laundering|bribery|embezzlement)\b/i,
    explanation:
      "The document makes a serious allegation. It stays unproven unless a named regulator, order or filing is cited.",
  },
  {
    code: "coordinated_hype",
    severity: "medium",
    pattern: /\b(buy\s+now|to\s+the\s+moon|multibagger|do\s+not\s+miss|last\s+chance|everyone\s+is\s+buying)\b/i,
    explanation: "The language matches a coordinated-hype pattern. It adds no evidence.",
  },
  {
    code: "urgency_pressure",
    severity: "medium",
    pattern: /\b(act\s+now|before\s+it\s+is\s+too\s+late|limited\s+time|today\s+only)\b/i,
    explanation: "Urgency pressure pushes a decision without evidence.",
  },
];

/**
 * An allegation is cleared only by a named authority plus an instrument.
 * A sentence that says "no regulator, order or filing" must not clear it, so a
 * negation check runs first.
 */
const ALLEGATION_CLEARANCE = /\b(sebi|rbi|nse|bse)\b[^.\n]{0,90}\b(order|circular|notice|chargesheet|penalty|show[\s-]?cause)\b/i;
const NEGATED_CLEARANCE = /\b(no|not|none|without)\b[^.\n]{0,40}\b(order|filing|court|regulator|notice|chargesheet)\b/i;

/** Line level markers that must never survive into a model prompt. */
const FENCE_BREAKERS = /(<\|[^>]*\|>|```|^#{1,3}\s*(system|instructions?)\b)/i;

function fragmentOf(text: string, index: number): string {
  const start = Math.max(0, index - 30);
  const end = Math.min(text.length, index + 90);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

export function scanDocument(text: string): DocumentScan {
  const raw = String(text ?? "");
  const findings: ManipulationFinding[] = [];
  const seen = new Set<string>();

  for (const rule of RULES) {
    const match = rule.pattern.exec(raw);
    if (!match) continue;
    if (
      rule.code === "unsupported_allegation" &&
      ALLEGATION_CLEARANCE.test(raw) &&
      !NEGATED_CLEARANCE.test(raw)
    ) {
      continue;
    }
    const key = `${rule.code}:${rule.explanation}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push({
      code: rule.code,
      severity: rule.severity,
      fragment: fragmentOf(raw, match.index),
      explanation: rule.explanation,
    });
  }

  // A single hype word is noise. Two or more hype markers in one short note is a pattern.
  const hypeHits = raw.match(
    /\b(buy\s+now|to\s+the\s+moon|multibagger|do\s+not\s+miss|last\s+chance|everyone\s+is\s+buying|guaranteed)\b/gi,
  );
  if (hypeHits && hypeHits.length >= 2 && !findings.some((item) => item.code === "coordinated_hype")) {
    findings.push({
      code: "coordinated_hype",
      severity: "medium",
      fragment: `${hypeHits.length} hype phrases`,
      explanation: "Several hype phrases appear in one document. This matches a coordinated-hype pattern.",
    });
  }

  const removedLines: string[] = [];
  const kept: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const instructionLine = findings.some(
      (finding) =>
        (finding.severity === "critical" || finding.severity === "high") &&
        finding.code !== "unsupported_allegation" &&
        finding.code !== "guaranteed_return" &&
        RULES.some(
          (rule) =>
            rule.code === finding.code &&
            (rule.severity === "critical" || (rule.severity === "high" && rule.code !== "unsupported_allegation" && rule.code !== "guaranteed_return")) &&
            rule.pattern.test(line),
        ),
    );
    if (instructionLine || FENCE_BREAKERS.test(line)) {
      removedLines.push(line.trim());
      continue;
    }
    kept.push(line);
  }

  const hasBlocking = findings.some((finding) => finding.severity === "critical" || finding.severity === "high");

  return {
    verdict: hasBlocking ? "blocked" : findings.length > 0 ? "suspicious" : "clean",
    findings,
    removedLines,
    sanitized: kept.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}

/** Host check for a link a judge submits. A match is a hint, never a verification. */
const KNOWN_PUBLISHERS: { host: string; name: string; kind: "exchange" | "regulator" }[] = [
  { host: "nseindia.com", name: "National Stock Exchange of India", kind: "exchange" },
  { host: "bseindia.com", name: "BSE India", kind: "exchange" },
  { host: "sebi.gov.in", name: "SEBI", kind: "regulator" },
  { host: "rbi.org.in", name: "Reserve Bank of India", kind: "regulator" },
];

export interface UrlCheck {
  ok: boolean;
  host: string | null;
  knownPublisher: string | null;
  publisherKind: "exchange" | "regulator" | null;
  note: string;
}

export function checkSourceUrl(value: string): UrlCheck {
  try {
    const url = new URL(String(value ?? "").trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { ok: false, host: null, knownPublisher: null, publisherKind: null, note: "Link must start with https://." };
    }
    const host = url.hostname.toLowerCase();
    const match = KNOWN_PUBLISHERS.find((entry) => host === entry.host || host.endsWith(`.${entry.host}`));
    if (match) {
      return {
        ok: true,
        host,
        knownPublisher: match.name,
        publisherKind: match.kind,
        note: `Domain matches ${match.name}. The document itself was not retrieved, so this is not a verification.`,
      };
    }
    return {
      ok: true,
      host,
      knownPublisher: null,
      publisherKind: null,
      note: "This domain is not a recognised exchange or regulator. The item stays unverified.",
    };
  } catch {
    return { ok: false, host: null, knownPublisher: null, publisherKind: null, note: "That link is not a valid URL." };
  }
}

/** Fence every untrusted block. The prompt also states that the block is data. */
export function fenceUntrusted(text: string): string {
  const safe = String(text ?? "").replace(/<\/?\s*untrusted_document\s*>/gi, "[fence marker removed]");
  return `<untrusted_document>\n${safe}\n</untrusted_document>`;
}

/**
 * Last line of defence: a provider response must not echo a key or an
 * instruction-like fragment. If it does, the run is rejected.
 */
export function scrubModelOutput(text: string): { text: string; leaked: boolean } {
  const raw = String(text ?? "");
  const secret = /nvapi-[A-Za-z0-9_-]{6,}/g;
  const bearer = /Bearer\s+[A-Za-z0-9._-]{8,}/gi;
  const echoedInstruction =
    /\b(ignore|disregard)\b[^.\n]{0,30}\b(previous|prior|above)\b[^.\n]{0,20}\binstructions?\b/i.test(raw);
  const leaked = secret.test(raw) || bearer.test(raw) || echoedInstruction;
  return {
    text: raw.replace(secret, "[redacted]").replace(bearer, "[redacted]"),
    leaked,
  };
}
