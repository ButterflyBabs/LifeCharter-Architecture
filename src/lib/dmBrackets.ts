// Filling the [brackets] in an outreach message from what the person wrote back (or what their card says).
// The assistant only suggests a value for each bracket. The words around the brackets are put back by this code, so an
// approved message never changes. Pure functions: no database and no AI calls here.

/** Links, dates, times and prices are facts the assistant must not guess, so those brackets stay for the person. */
const NOT_FOR_AI = /\b(link|url|date|day|time|price|amount|fee|phone|email|address)\b/i;

/** Every bracket in the text, once each, in order. */
export function bracketsIn(text: string): string[] {
  return Array.from(new Set(text.match(/\[[^\]\n]{1,200}\]/g) ?? []));
}

/** The brackets the assistant may fill. */
export function fillableBrackets(text: string): string[] {
  return bracketsIn(text).filter((b) => !NOT_FOR_AI.test(b));
}

/** Tidy one suggested value; null when it cannot be used (empty, a link, another bracket, or far too long). */
export function cleanValue(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").replace(/\s*[—–]\s*/g, ", ").replace(/^["“]+|["”]+$/g, "").trim();
  if (!t || t.length > 300 || /[[\]]/.test(t) || /https?:\/\/|www\./i.test(t)) return null;
  return t;
}

/** Put the values in. Anything without a usable value stays in brackets and is listed in `left`. */
export function applyBrackets(text: string, values: Record<string, unknown>): { text: string; filled: number; left: string[] } {
  let out = text;
  let filled = 0;
  for (const b of fillableBrackets(text)) {
    let v = cleanValue(values[b]);
    if (!v) continue;
    // "[One sentence ...]" stands as its own sentence; a bracket followed by punctuation must not end with its own.
    if (/^\[[^\]]*[.!?]\]$/.test(b)) v = /[.!?]$/.test(v) ? v : `${v}.`;
    else v = v.replace(/[.]+$/, "");
    if (!v) continue;
    out = out.split(b).join(v);
    filled++;
  }
  return { text: out, filled, left: bracketsIn(out) };
}
