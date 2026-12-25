/**
 * Indexed names: `x_{i+1}`, `A_{ij}`, `\hat{y}_i` and `x^{(i)}`.
 *
 * Under a sum over i, `x_i` is not one symbol: it is a family with a value
 * for every i. Read as a constant, `\sum_{i=1}^3 x_i = 3 x_i` was a
 * checkmark. This module takes a name apart, so the types, the sampler and
 * the evaluator agree on what is an index.
 */

export interface IndexedName {
  /** the name without its index: `x` of `x_i`, `x^*` of `x_i^*` */
  base: string;
  /** the index expressions: `i`, `i+1`, `3` */
  indices: string[];
}

/** Words that are written as a subscript and are not three indices. */
const WORDS = /^(min|lim|sim|init|is|it)$/;

function indexList(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[,|]/)) {
    if (/^\d+$/.test(part) || /[+-]/.test(part)) out.push(part);
    else if (/^[A-Za-z]{3,}$/.test(part) && !/^[i-np-t]+$/.test(part)) return [];
    else if (WORDS.test(part)) return [];
    else out.push(...part);
  }
  return out;
}

const cache = new Map<string, IndexedName | null>();

/** The parts of an indexed name, or null when the name has no index. */
export function indexedName(name: string): IndexedName | null {
  let found = cache.get(name);
  if (found === undefined) {
    found = split(name);
    cache.set(name, found);
  }
  return found;
}

function split(name: string): IndexedName | null {
  const m = /^(.+?)(?:_([^^]+))?(?:\^(.+))?$/.exec(name);
  if (!m) return null;
  let base = m[1];
  const indices: string[] = [];
  const isIndex = (text: string): boolean => /^[A-Za-z0-9+\-,|]+$/.test(text) && /[A-Za-z0-9]$/.test(text);
  if (m[2] !== undefined) {
    if (isIndex(m[2])) indices.push(...indexList(m[2]));
    if (!indices.length) base += `_${m[2]}`;
  }
  if (m[3] !== undefined) {
    const inner = m[3].replace(/^\((.*)\)$/, '$1');
    const list = isIndex(inner) ? indexList(inner) : [];
    // the mark keeps x^{(i)} and x_i two families
    if (list.length) {
      indices.push(...list);
      base += '^';
    } else base += `^${m[3]}`;
  }
  return indices.length ? { base, indices } : null;
}

/** The value of an index expression such as `2i+1`, or null when a letter has none. */
export function indexValue(expr: string, valueOf: (letter: string) => number | undefined): number | null {
  if (!/^([+-]?(\d+[A-Za-z]?|[A-Za-z]))+$/.test(expr)) return null;
  let total = 0;
  for (const [, sign, digits, letter] of expr.matchAll(/([+-]?)(\d*)([A-Za-z]?)/g)) {
    if (!digits && !letter) continue;
    const value = letter ? valueOf(letter) : 1;
    if (value === undefined) return null;
    total += (sign === '-' ? -1 : 1) * (digits ? Number(digits) : 1) * value;
  }
  return total;
}

/** Does the name depend on one of these indices? */
export function mentionsIndex(name: string, isBound: (letter: string) => boolean): boolean {
  const parts = indexedName(name);
  return parts !== null && parts.indices.some((expr) => [...expr].some((ch) => /[A-Za-z]/.test(ch) && isBound(ch)));
}

/** The name of one member of a family: `x_{i+1}` at i = 2 is `x_3`. */
export function memberName(name: string, valueOf: (letter: string) => number | undefined): string {
  const parts = indexedName(name);
  if (!parts) return name;
  return `${parts.base}_${parts.indices.map((expr) => indexValue(expr, valueOf) ?? expr).join(',')}`;
}
