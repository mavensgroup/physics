// Labels in lab files are plain text ("V_eff(r)", "-0.5"). These helpers give them
// mathematical typography, both in HTML and on canvas, without touching the content.

export interface TextRun {
  text: string;
  sub: boolean;
}

// The symbol may end in a prime or in an accent placed over it (φ̇). ⊕ ∥ ⊥ and ½ may stand in a subscript.
const SUBSCRIPT = /(?<=[A-Za-z\u0370-\u03ff\u0300-\u036f'′])_([A-Za-z0-9\u0370-\u03ff\u2295\u2225\u22a5\u00bd]+)/g;

export function toRuns(text: string): TextRun[] {
  const runs: TextRun[] = [];
  let last = 0;
  for (const m of text.matchAll(SUBSCRIPT)) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index), sub: false });
    runs.push({ text: m[1]!, sub: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), sub: false });
  return runs;
}

/** Replaces a leading hyphen on a number with a true minus sign. */
export function withMinus(text: string): string {
  return text.replace(/^-(?=[\d.])/, "\u2212");
}

/** Symbols such as ° and × sit against the number; other units take a space. */
export function withUnit(value: string, unit?: string): string {
  if (!unit) return value;
  return /^[°×′″]/.test(unit) ? value + unit : `${value}\u00a0${unit}`;
}
