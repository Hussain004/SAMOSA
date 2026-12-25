import { renderTokens, tokenize, type Token } from './lex.ts';
import { ACCENTS, GREEK, GLYPH_ACCENTS, toDisplay } from './notation.ts';
import { rat, ratFromDecimal } from './rational.ts';
import { indexedName } from './indices.ts';
import { childrenOf, ParseFailure, type Assertion, type Node, type Op, type ParsedRow, type Relation, type RowPart, type Span } from './ir.ts';

/**
 * The parser: a Pratt parser over the tokens produced by lex.ts.
 *
 * Precedence, highest first:
 *
 *   1. postfix: ^ _ ' !
 *   2. prefix: unary minus, \nabla, \partial, and the expectation operators
 *   3. juxtaposition and \cdot \times \otimes \odot \oslash
 *   4. /, which binds looser than juxtaposition, so a/bc means a/(bc)
 *   5. + and -
 *   6. relations, handled at the row level
 */

export interface ParseOptions {
  /** names that are functions, so that f(x) is an application and not a product */
  knownFns?: Set<string>;
  /**
   * names that are values: declared as a scalar, a vector or a matrix, or
   * defined earlier in the derivation. `A (B + C)` and `x (y + z)` are then
   * products, never a call to an unknown function A or x.
   */
  knownValues?: Set<string>;
  /** the symbols the row writes without a script, so `x^n` next to x is a power */
  bare?: Set<string>;
  /** the macros a source defines, by name without the backslash (review 5.6) */
  macros?: Map<string, Macro>;
}

/**
 * A macro a paper defines, with `\newcommand` or `\DeclareMathOperator`.
 *
 * The body is the raw text of the definition, with the parameters still in
 * it as `#1` to `#9`. An operator is the `\DeclareMathOperator` kind: it is
 * read as `\operatorname`, so `\Tr` behaves the way `\operatorname{Tr}`
 * would.
 */
export interface Macro {
  name: string;
  arity: number;
  body: string;
  operator: boolean;
}

/** One balanced `{...}` group of a string, spaces before it skipped. */
function readGroupText(text: string, i: number): { text: string; end: number } | null {
  while (i < text.length && /\s/.test(text[i])) i++;
  if (text[i] !== '{') return null;
  let depth = 1;
  for (let j = i + 1; j < text.length; j++) {
    if (text[j] === '{') depth++;
    if (text[j] === '}') {
      depth--;
      if (depth === 0) return { text: text.slice(i + 1, j), end: j + 1 };
    }
  }
  return null;
}

/** The source without the comments, which is where the macros live. */
function stripComments(src: string): string {
  const lines = src.split('\n');
  const out: string[] = [];
  for (const line of lines) {
    let cut = -1;
    for (let j = 0; j < line.length; j++) {
      if (line[j] !== '%') continue;
      let slashes = 0;
      for (let k = j - 1; k >= 0 && line[k] === '\\'; k--) slashes++;
      if (slashes % 2 === 0) {
        cut = j;
        break;
      }
    }
    out.push(cut >= 0 ? line.slice(0, cut) : line);
  }
  return out.join('\n');
}

const MACRO_HEAD = /\\(?:(renewcommand|newcommand|DeclareMathOperator))\*?\s*/g;

/**
 * The macros a source defines.
 *
 * `\newcommand{\norm}[1]{\lVert #1 \rVert}` and
 * `\DeclareMathOperator{\Tr}{Tr}` are the shapes the plan promised, and the
 * two are what this reads (review 5.6). A macro that redefines a command
 * SAMOSA already knows is ignored, so a paper cannot change what `\det`
 * means under the checker.
 */
export function harvestMacros(src: string): Map<string, Macro> {
  const out = new Map<string, Macro>();
  const text = stripComments(src);
  MACRO_HEAD.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MACRO_HEAD.exec(text))) {
    const kind = m[1];
    const operator = kind === 'DeclareMathOperator';
    let i = m.index + m[0].length;
    let name: string;
    if (text[i] === '{') {
      const inner = readGroupText(text, i);
      if (!inner) continue;
      const nm = /^\\([A-Za-z]+)$/.exec(inner.text.trim());
      if (!nm) continue;
      name = nm[1];
      i = inner.end;
    } else if (text[i] === '\\') {
      const nm = /^\\([A-Za-z]+)/.exec(text.slice(i));
      if (!nm) continue;
      name = nm[1];
      i += nm[0].length;
    } else {
      continue;
    }
    let arity = 0;
    const opt = /^\s*\[(\d)\]/.exec(text.slice(i));
    if (opt) {
      arity = Number(opt[1]);
      i += opt[0].length;
    }
    const body = readGroupText(text, i);
    if (!body) continue;
    // parameters without their count are not read: `\def` style, which this
    // does not promise
    if (!operator && /#\d/.test(body.text) && arity === 0) continue;
    // a macro that redefines a command SAMOSA reads itself is not taken:
    // the checker keeps its own meaning of `\det`
    if (PROTECTED_COMMANDS.has(name) || GREEK.has(name) || ACCENTS.has(name)) continue;
    out.set(name, { name, arity, body: body.text.trim(), operator });
  }
  return out;
}

/**
 * Splices the expansion of every macro use into the token stream.
 *
 * The pass is token level, so the parser reads the body where the use
 * stood: the postfix `^2` of `\norm{x}^2` lands on the body the same way it
 * lands on `\|x\|^2`, and the arguments of `\Tr(AB)` are read by the body
 * the way they are read by `\operatorname{Tr}` (review 5.6). Every token of
 * the expansion carries the span of the use, because that is where the
 * mathematics the reader sees sits.
 */
function expandMacroUses(tokens: Token[], macros: Map<string, Macro> | undefined, rowText: string): Token[] {
  if (!macros?.size) return tokens;
  const out = tokens.slice();
  let expansions = 0;
  for (let i = 0; i < out.length && expansions <= 64; i++) {
    const t = out[i];
    if (t.type !== 'cmd') continue;
    const macro = macros.get(t.value);
    if (!macro) continue;
    // the arguments, the way LaTeX reads them: a group, or the next operand
    const args: string[] = [];
    let j = i + 1;
    let end = t.to;
    for (let k = 0; k < macro.arity; k++) {
      const tok = out[j];
      if (!tok) break;
      if (tok.type === 'lbrace') {
        let depth = 0;
        let z = j;
        for (; z < out.length; z++) {
          if (out[z].type === 'lbrace') depth++;
          if (out[z].type === 'rbrace') {
            depth--;
            if (depth === 0) break;
          }
        }
        const close = out[z];
        if (!close) break;
        args.push(rowText.slice(tok.from, close.to).slice(1, -1));
        end = close.to;
        j = z + 1;
        continue;
      }
      const operand = tok.type === 'ident' || tok.type === 'num' || tok.type === 'cmd' || tok.type === 'lparen';
      if (!operand) break;
      args.push(rowText.slice(tok.from, tok.to));
      end = tok.to;
      j++;
    }
    if (args.length < macro.arity) {
      // the use is malformed: it stays, and the parser names it
      continue;
    }
    const body = macro.operator
      ? `\\operatorname{${macro.body}}`
      : macro.body.replace(/#(\d)/g, (_, n: string) => args[Number(n) - 1] ?? '');
    const spliced = tokenize(body)
      .filter((tok) => tok.type !== 'eof')
      .map((tok) => ({ ...tok, from: t.from, to: end }));
    out.splice(i, j - i, ...spliced);
    expansions++;
    // the spliced tokens are read in place, so a macro inside a body
    // expands too
    i -= 1;
  }
  return out;
}

/**
 * Blanks the macro definitions a row itself carries, so a definition written
 * in the middle of the mathematics parses as nothing and the offsets of the
 * row stay where they were.
 */
function blankMacroDefinitions(text: string): string {
  const clean = stripComments(text);
  if (!/\\(?:renewcommand|newcommand|DeclareMathOperator)/.test(clean)) return text;
  const chars = [...text];
  MACRO_HEAD.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MACRO_HEAD.exec(clean))) {
    const start = m.index;
    let j = m.index + m[0].length;
    if (clean[j] === '{') {
      const inner = readGroupText(clean, j);
      if (!inner) continue;
      j = inner.end;
    } else if (clean[j] === '\\') {
      const nm = /^\\([A-Za-z]+)/.exec(clean.slice(j));
      if (!nm) continue;
      j += nm[0].length;
    } else {
      continue;
    }
    const opt = /^\s*\[(\d)\]/.exec(clean.slice(j));
    if (opt) j += opt[0].length;
    const body = readGroupText(clean, j);
    if (!body) continue;
    for (let k = start; k < body.end && k < chars.length; k++) chars[k] = ' ';
  }
  return chars.join('');
}

export const DEFAULT_FUNCTIONS = new Set([
  'exp',
  'log',
  'ln',
  'sin',
  'cos',
  'tan',
  'tanh',
  'det',
  'tr',
  'trace',
  'sigmoid',
  'sigma',
  'relu',
  'softmax',
  'conj',
  'logdet',
  'norm',
  'abs',
  'sech',
  'sqrt',
  'var',
  'cov',
  'conj',
]);

/**
 * The commands SAMOSA reads itself, which a macro cannot redefine: a paper
 * does not change what `\det` means under the checker.
 */
const PROTECTED_COMMANDS = new Set([
  'frac', 'dfrac', 'tfrac', 'sqrt', 'nabla', 'partial', 'sum', 'prod',
  'langle', 'rangle', 'mathrm', 'operatorname', 'mathsf', 'mathtt', 'mathbb',
  'det', 'exp', 'log', 'ln', 'sin', 'cos', 'tan', 'tanh', 'sigmoid', 'sigma',
  'relu', 'softmax', 'conj', 'text', 'begin', 'end', 'left', 'right', 'overbrace',
  'underbrace',
]);

/** Commands that name a symbol rather than an operation. */
const SYMBOL_COMMANDS = new Set([
  'imath',
  'jmath',
  'ell',
  'hbar',
  'Re',
  'Im',
  'Pr',
  'varnothing',
  'aleph',
  'wp',
]);

/** Commands that act as relations. */
const RELATION_COMMANDS: Record<string, Relation> = {
  le: 'le',
  leq: 'le',
  ge: 'ge',
  geq: 'ge',
  preceq: 'le',
  succeq: 'ge',
  approx: 'approx',
  sim: 'sim',
  simeq: 'approx',
  equiv: '=',
  neq: 'other',
  ne: 'other',
  propto: 'propto',
  coloneqq: ':=',
  Rightarrow: '=>',
  implies: '=>',
  iff: '<=>',
  Leftrightarrow: '<=>',
  to: 'other',
  mapsto: 'other',
  in: 'other',
  notin: 'other',
  subset: 'other',
  subseteq: 'other',
  supset: 'other',
  supseteq: 'other',
  models: 'other',
  indep: 'other',
  independent: 'other',
};

/** The Greek letters that are nearly always a coefficient, never a function. */
const COEFFICIENTS = new Set([
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'eta', 'theta',
  'kappa', 'lambda', 'nu', 'rho', 'tau', 'omega',
]);

/** Commands that end the unbracketed argument of a function: `\sin x \cos y`. */
const ARGUMENT_ENDS = new Set([
  'operatorname', 'mathrm', 'mathbb', 'frac', 'dfrac', 'tfrac', 'sum', 'prod', 'int', 'nabla', 'partial',
]);

/** Commands that stop implicit multiplication (they are not operands). */
const NON_OPERAND_COMMANDS = new Set([
  ...Object.keys(RELATION_COMMANDS),
  'text',
  'nonumber',
  'notag',
  'label',
  'tag',
  'hline',
  'cline',
  'rangle',
]);

/** A token used past the end of a slice, so the parser always sees an end. */
const EOF_TOKEN: Token = { type: 'eof', value: '', from: 0, to: 0 };

/**
 * The functions whose double bar separates two arguments.
 *
 * In the information theory literature the double bar is a divergence, and in
 * the probability literature the vertical bar is a conditioning. Both are
 * written with a bar that looks like the one of a norm.
 */
const DIVERGENCES = new Set(['d', 'kl', 'd_kl', 'dkl', 'div', 'chi']);

/** The name without its accents: `\mathrm{KL}` is `KL`. */
function plainName(name: string): string {
  return name.replace(/^(\\[A-Za-z]+)+/, '').toLowerCase();
}

export class Parser {
  /** how far the parser has read: the tokens after it are the ones it did not use */
  pos = 0;
  /** is the next factor the first of its product? */
  private firstFactor = false;
  /** is the parser inside the arguments of a divergence? */
  private inDivergence = false;
  /** how many factors the last product had, so a quotient knows what it divides by */
  private factors = 1;
  /** stop a product at a bar, so a call can read a condition */
  private stopAtBar = false;

  /** The tokens of a \partial numerator after the operator, so a caller can tell a bare operator from one with an operand. */
  static tokensAfterPartial(numTokens: Token[]): Token[] {
    let start = 0;
    if (numTokens[0]?.value === 'partial') {
      start = 1;
      if (numTokens[start]?.type === 'sup') start += 2;
    }
    return numTokens.slice(start).filter((t) => t.type !== 'eof');
  }

  private readonly tokens: Token[];
  private readonly opts: ParseOptions;

  constructor(tokens: Token[], _src: string, opts: ParseOptions = {}) {
    this.tokens = tokens;
    this.opts = opts;
  }

  private get cur(): Token {
    return this.tokens[this.pos] ?? EOF_TOKEN;
  }

  /** The type of the current token, without narrowing the token itself. */
  private kind(): Token['type'] {
    return (this.tokens[this.pos] ?? EOF_TOKEN).type;
  }

  private expect(type: Token['type'], what: string): Token {
    if (this.kind() !== type) {
      throw new ParseFailure(`expected ${what}`, { from: this.cur.from, to: this.cur.to });
    }
    const t = this.cur;
    this.pos++;
    return t;
  }

  // ---------------------------------------------------------------- symbols

  /**
   * Does this name look like a function?
   *
   * The known functions always do. A name that starts with a lowercase letter
   * usually does, because a capital name is a matrix in this notation.
   */
  private looksLikeCall(name: string): boolean {
    if (this.isFnName(name)) return true;
    if (this.opts.knownFns?.has(name)) return true;
    // n(n+1) and k(k-1): a size times arithmetic on sizes
    if (/^[nmkijNMK]$/.test(name) && this.groupIsCounting()) return false;
    if (this.firstFactor) return true;
    const first = name[0];
    return first !== undefined && /[a-z]/.test(first);
  }

  /** Is the group ahead arithmetic on sizes and indices, such as (n+1)? */
  private groupIsCounting(): boolean {
    let text = '';
    for (let i = this.pos + 1; i < this.tokens.length && this.tokens[i].type !== 'rparen'; i++) {
      const t = this.tokens[i];
      if (t.type === 'cmd') return false;
      text += t.value;
    }
    return /^[nmkijNMK0-9+-]+$/.test(text) && /[0-9+-]/.test(text);
  }

  private isFnName(name: string): boolean {
    if (this.opts.knownFns?.has(name)) return true;
    return DEFAULT_FUNCTIONS.has(name);
  }

  private makeSym(accents: string[], base: string, sub: string | null, labelSup: string | null, span: Span): Node {
    const prefix = accents.map((a) => `\\${a}`).join('');
    let name = prefix + base;
    if (sub) name += `_${sub}`;
    if (labelSup) name += `^${labelSup}`;
    return { k: 'sym', name, display: toDisplay(name), span };
  }

  /** Reads the body of a braced group as raw text, for subscripts and labels. */
  private rawGroupText(): { text: string; span: Span } {
    const open = this.expect('lbrace', '{');
    const start = this.pos;
    let depth = 1;
    let end = open.to;
    while (this.pos < this.tokens.length) {
      const t = this.cur;
      if (t.type === 'lbrace') depth++;
      if (t.type === 'rbrace') {
        depth--;
        if (depth === 0) {
          end = t.to;
          this.pos++;
          break;
        }
      }
      this.pos++;
    }
    const text = renderTokens(this.tokens.slice(start, this.pos - 1)).trim();
    return { text, span: { from: open.from, to: end } };
  }

  /**
   * Reads the two halves of a fraction.
   *
   * \frac{1}{2} is the usual form, but \frac12 is also common, where the two
   * digits share one token.
   */
  private readFractionParts(): { num: { text: string; span: Span }; den: { text: string; span: Span } } {
    if (this.kind() === 'lbrace') {
      const num = this.rawGroupText();
      const den = this.readGroupOrToken();
      return { num, den };
    }
    const first = this.cur;
    if (first.type === 'num' && first.value.length >= 2) {
      this.pos++;
      const numText = first.value.slice(0, 1);
      const denText = first.value.slice(1);
      return {
        num: { text: numText, span: { from: first.from, to: first.from + 1 } },
        den: { text: denText, span: { from: first.from + 1, to: first.to } },
      };
    }
    const num = this.readGroupOrToken();
    const den = this.readGroupOrToken();
    return { num, den };
  }

  /** Reads a group, or a single token when the group is omitted (\frac12). */
  private readGroupOrToken(): { text: string; span: Span } {
    if (this.kind() === 'lbrace') return this.rawGroupText();
    const t = this.cur;
    this.pos++;
    return { text: t.type === 'cmd' ? `\\${t.value}` : t.value, span: { from: t.from, to: t.to } };
  }

  /**
   * Reads the variable of a proportionality, the subscript of \\propto.
   *
   * It returns the name of the variable and how many tokens it took, so the
   * caller can drop them from the right hand side.
   */
  readProportionalityVariable(): { name: string; tokens: number } {
    const start = this.pos;
    this.pos++; // the underscore
    const sub = this.readSubscript();
    return { name: sub.text, tokens: this.pos - start };
  }

  /** Reads a subscript, which may be a group or a single token. */
  private readSubscript(): { text: string; span: Span } {
    if (this.kind() === 'lbrace') return this.rawGroupText();
    const t = this.cur;
    this.pos++;
    return { text: t.value, span: { from: t.from, to: t.to } };
  }

  /** Reads a superscript, which may be a group or a single token. */
  private readSuperscript(): { text: string; tokens: Token[]; span: Span } {
    if (this.kind() === 'lbrace') {
      const start = this.pos;
      const { text, span } = this.rawGroupText();
      const tokens = this.tokens.slice(start + 1, this.pos - 1);
      return { text, tokens, span };
    }
    const t = this.cur;
    this.pos++;
    const text = t.type === 'cmd' ? `\\${t.value}` : t.value;
    return { text, tokens: [t], span: { from: t.from, to: t.to } };
  }

  // --------------------------------------------------------------- scripts

  /**
   * Applies the sub and superscripts of a symbol.
   *
   * A superscript can mean transpose, inverse, a power, or nothing at all
   * (a label such as the plus in P^+). Only the first three change the
   * meaning of the expression.
   */
  private applyScripts(base: Node, accents: string[], baseLatex: string): Node {
    let sub: string | null = null;
    let labelSup: string | null = null;
    let spanEnd = base.span.to;
    const scripts: Array<{ kind: 'transpose' | 'dagger' | 'inverse' | 'inverseT' | 'sqrtm' | 'invSqrtm' | 'power'; text?: string; exponent?: Node; note?: string; to: number }> = [];
    let note: string | undefined;

    // the scripts may come in either order, so P^\kappa_{B_R} works
    for (;;) {
      if (this.kind() === 'sub' && sub === null) {
        this.pos++;
        const s = this.readSubscript();
        sub = s.text;
        spanEnd = s.span.to;
        continue;
      }
      if (this.kind() === 'sup') {
        this.pos++;
        const sup = this.readSuperscript();
        const classified = classifySuperscript(sup.text);
        spanEnd = sup.span.to;
        if (classified.kind === 'label') {
          const read = labelSup === null ? this.readExponent(sup, this.scriptedName(accents, baseLatex, sub)) : null;
          if (read?.exponent) scripts.push({ kind: 'power', exponent: read.exponent, note: read.note, to: sup.span.to });
          else {
            labelSup = sup.text;
            note = read?.note;
          }
          continue;
        }
        scripts.push({
          kind: classified.kind,
          text: classified.kind === 'power' ? classified.powerText : undefined,
          to: sup.span.to,
        });
        continue;
      }
      break;
    }

    // the symbol keeps its subscript and its label, whatever happens to the scripts
    let node: Node = base;
    if (node.k === 'sym') {
      // `p_i` and `z_j` are components when the base is a declared vector
      // or matrix; the types layer decides that. Otherwise they are symbols
      // of their own.
      node = this.makeSym(accents, baseLatex, sub, labelSup, {
        from: node.span.from,
        to: spanEnd,
      });
      if (note) node.note = note;
    }

    for (const script of scripts) {
      const span = { from: node.span.from, to: script.to };
      if (script.kind === 'dagger') {
        node = { k: 'op', op: 'dagger', args: [node], span };
      } else if (script.kind === 'transpose') {
        node = { k: 'op', op: 'T', args: [node], span };
      } else if (script.kind === 'inverse') {
        node = { k: 'op', op: 'inv', args: [node], span };
      } else if (script.kind === 'inverseT') {
        node = { k: 'op', op: 'invT', args: [node], span };
      } else if (script.kind === 'sqrtm') {
        node = { k: 'op', op: 'sqrtm', args: [node], span };
      } else if (script.kind === 'invSqrtm') {
        node = { k: 'op', op: 'inv', args: [{ k: 'op', op: 'sqrtm', args: [node], span }], span };
      } else if (script.exponent) {
        node = { k: 'op', op: 'pow', args: [node, script.exponent], span };
        if (script.note) node.note = script.note;
      } else {
        node = makePower(node, powerValue(script.text ?? '2'), { from: node.span.from, to: script.to }, span);
      }
    }
    return node;
  }

  private scriptedName(accents: string[], base: string, sub: string | null): string {
    const node = this.makeSym(accents, base, sub, null, { from: 0, to: 0 });
    return node.k === 'sym' ? node.name : '';
  }

  /**
   * A superscript that may be an exponent: `x^n`, `a^{k+1}`, `(1+x)^i`.
   *
   * A star, a word, a parenthesised index and a capital word are labels, and
   * the answer is null. Anything on a base that is a value of the row is an
   * exponent. What is left, the `x^n` of a row that never writes x by itself,
   * is a label or the n-th x, and says so.
   */
  private readExponent(sup: { text: string; tokens: Token[] }, base: string | null): { exponent?: Node; note?: string } | null {
    const text = sup.text.replace(/\s+/g, '');
    if (/^\(.*\)$|[+\-*]$|[,|'=<>]|[A-Za-z]{3,}(?<!\\[A-Za-z]+)/.test(text)) return null;
    if (/\\(star|ast|prime|circ|infty|perp|pi|mathrm|text|mathsf|mathbf|mathit|mathcal|rm|operatorname)\b/.test(text)) return null;
    let exponent: Node;
    try {
      const inner = new Parser(sup.tokens, '', this.opts);
      exponent = inner.parseExpression();
      if (inner.pos < sup.tokens.length && inner.kind() !== 'eof') return null;
    } catch {
      return null;
    }
    if (hasRaw(exponent)) return null;
    if (base === null) return { exponent };
    if (this.isDeclared(`${base}^${sup.text}`)) return null;
    const names = [base, indexedName(base)?.base ?? base];
    if (names.some((name) => this.isDeclared(name))) return { exponent };
    const shown = `${toDisplay(base)}^${toDisplay(text)}`;
    const counting = /[0-9+\-*/]/.test(text) || /^[nmkijNMK]$/.test(text);
    if (names.some((name) => this.opts.bare?.has(name)) && counting) return { exponent, note: `${shown} is read as a power` };
    if (!counting) return null;
    return { note: `${shown} is read as a name, not as a power; declare ${toDisplay(base)} to read it as a power` };
  }

  // ------------------------------------------------------------ expressions

  /** Parses a full expression at the lowest precedence level. */
  parseExpression(): Node {
    return this.parseAdditive();
  }

  private parseAdditive(): Node {
    let left = this.parseRatio();
    for (;;) {
      const t = this.cur;
      if (t.type === 'op' && (t.value === '+' || t.value === '-')) {
        this.pos++;
        const right = this.parseRatio();
        left = {
          k: 'op',
          op: t.value === '+' ? 'add' : 'sub',
          args: [left, right],
          span: { from: left.span.from, to: right.span.to },
        };
        continue;
      }
      if (t.type === 'csym' && (t.value === '+' || t.value === '-')) {
        this.pos++;
        const right = this.parseRatio();
        left = {
          k: 'op',
          op: t.value === '+' ? 'add' : 'sub',
          args: [left, right],
          span: { from: left.span.from, to: right.span.to },
        };
        continue;
      }
      return left;
    }
  }

  private parseRatio(): Node {
    let left = this.parseProduct();
    while (this.kind() === 'op' && this.cur.value === '/') {
      this.pos++;
      const right = this.parseProduct();
      const span = { from: left.span.from, to: right.span.to };
      const several = this.factors > 1;
      // half the papers mean (1/2) x by `1/2 x` and the other half 1/(2x), as
      // in `1/2\pi`: a guess either way is a false verdict for somebody
      if (several && left.k === 'num') {
        left = { k: 'raw', text: 'a number, a slash and a product: write \\frac{1}{2} x or 1/(2x), so there is one way to read it', span };
        continue;
      }
      left = { k: 'op', op: 'div', args: [left, right], span };
      if (several) left.note = 'a/bc is read as a/(bc), everything after the slash is the denominator';
    }
    return left;
  }

  private parseProduct(): Node {
    // the first factor of a product may be a call, such as J(x, y)
    this.firstFactor = true;
    let left = this.parseUnary();
    this.firstFactor = false;
    let factors = 1;
    for (;;) {
      const t = this.cur;
      let op: Op | null = null;
      let note: string | undefined;
      if (t.type === 'op' && t.value === '*') op = 'mul';
      // a dot or a times between two vectors is the inner or the cross
      // product, and a product anywhere else; the types decide which
      else if (t.type === 'cmd' && t.value === 'cdot') op = 'dot';
      else if (t.type === 'cmd' && t.value === 'times') op = 'cross';
      else if (t.type === 'cmd' && t.value === 'otimes') op = 'kron';
      else if (t.type === 'cmd' && t.value === 'odot') op = 'had';
      else if (t.type === 'cmd' && t.value === 'circ') {
        op = 'had';
        note = '\\circ is read as the element wise product';
      } else if (t.type === 'cmd' && (t.value === 'oslash' || t.value === 'ast')) {
        // an element wise quotient and a convolution, which the engine has
        // no operation for: read as a product, false rows held
        this.pos++;
        this.parseUnary();
        left = { k: 'raw', text: `\\${t.value} is not read`, span: { from: left.span.from, to: t.to } };
        continue;
      }

      if (op) {
        this.pos++;
        let right = this.parseUnary();
        // `x \cdot A y` is x dotted with A y, so the factors after a dot
        // belong together
        while (op === 'dot' && this.startsOperand() && !this.startsProductOperator()) {
          const next = this.parseUnary();
          right = { k: 'op', op: 'mul', args: [right, next], span: { from: right.span.from, to: next.span.to } };
        }
        left = { k: 'op', op, args: [left, right], span: { from: left.span.from, to: right.span.to } };
        if (note) left.note = note;
        factors++;
        continue;
      }

      // implicit multiplication: A B, 2x, x y
      if (this.startsOperand()) {
        const right = this.parseUnary();
        left = { k: 'op', op: 'mul', args: [left, right], span: { from: left.span.from, to: right.span.to } };
        factors++;
        continue;
      }
      this.factors = factors;
      return left;
    }
  }

  /** Is the current token an operator between two factors, like \\cdot? */
  private startsProductOperator(): boolean {
    return this.cur.type === 'cmd' && ['cdot', 'times', 'otimes', 'odot', 'circ', 'oslash', 'ast'].includes(this.cur.value);
  }

  /** Can the current token start an operand? */
  private startsOperand(): boolean {
    const t = this.cur;
    switch (t.type) {
      case 'num':
      case 'ident':
      case 'lbrace':
      case 'lparen':
      case 'lbrack':
      case 'begin':
        return true;
      case 'cmd':
        return (
          !NON_OPERAND_COMMANDS.has(t.value) &&
          !['left', 'right'].includes(t.value) &&
          t.value !== 'nonumber'
        );
      // A bar can start a norm or an absolute value. The parser finds the
      // matching bar before it parses what is inside, so the closing bar is
      // never mistaken for the start of another factor. In a call, the bar
      // is a condition and has to be left for parseArgs.
      case 'op':
        // An ellipsis is a factor in a list, `(a, ..., b)`, and not an operator.
        return (
          t.value === '.' &&
          this.tokens[this.pos + 1]?.value === '.' &&
          this.tokens[this.pos + 2]?.value === '.'
        );
      case 'csym':
        if (this.stopAtBar && (t.value === '|' || t.value === '\\|')) {
          // A bar with a matching bar ahead is a norm or an absolute value,
          // not the condition of a call: `2\|x\|` is still a product.
          return this.barAhead(t.value);
        }
        return t.value !== "'";
      default:
        return false;
    }
  }

  /** Is there a matching bar ahead, so this bar opens a norm or an absolute value? */
  private barAhead(kind: string): boolean {
    let depth = 0;
    for (let i = this.pos + 1; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (t.type === 'lparen' || t.type === 'lbrack' || t.type === 'lbrace') depth++;
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        if (depth > 0) depth--;
      } else if (depth === 0 && t.type === 'csym' && t.value === kind) {
        return true;
      }
    }
    return false;
  }

  private parseUnary(): Node {
    const t = this.cur;
    if (t.type === 'op' && t.value === '-') {
      this.pos++;
      const arg = this.parseUnary();
      return { k: 'op', op: 'neg', args: [arg], span: { from: t.from, to: this.closingParen(t.to, [arg]) } };
    }
    if (t.type === 'op' && t.value === '+') {
      this.pos++;
      return this.parseUnary();
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Node {
    let node = this.parsePrimary();
    for (;;) {
      const t = this.cur;
      if (t.type === 'sup') {
        this.pos++;
        const sup = this.readSuperscript();
        const classified = classifySuperscript(sup.text);
        if (classified.kind === 'dagger') {
          node = { k: 'op', op: 'dagger', args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'transpose') {
          node = { k: 'op', op: 'T', args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'inverse') {
          node = { k: 'op', op: 'inv', args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'inverseT') {
          node = { k: 'op', op: 'invT', args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'sqrtm') {
          node = { k: 'op', op: 'sqrtm', args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'invSqrtm') {
          const root: Node = { k: 'op', op: 'sqrtm', args: [node], span: sup.span };
          node = { k: 'op', op: 'inv', args: [root], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === 'power') {
          node = makePower(node, powerValue(classified.powerText), sup.span, { from: node.span.from, to: sup.span.to });
        } else if (this.readExponent(sup, null)?.exponent) {
          const exponent = this.readExponent(sup, null)!.exponent!;
          node = { k: 'op', op: 'pow', args: [node, exponent], span: { from: node.span.from, to: sup.span.to } };
        } else {
          node = {
            k: 'raw',
            text: `superscript {${sup.text}} on a non symbol`,
            span: { from: node.span.from, to: sup.span.to },
          };
        }
        continue;
      }
      if (t.type === 'sub') {
        // a subscript on something that is not a symbol is a bound index
        this.pos++;
        const sub = this.readSubscript();
        node = {
          k: 'raw',
          text: `subscript {${sub.text}} on a non symbol`,
          span: { from: node.span.from, to: sub.span.to },
        };
        continue;
      }
      if (t.type === 'csym' && t.value === "'") {
        this.pos++;
        // A prime on a matrix or vector means transpose (the econometrics
        // convention). On a scalar it is part of the name.
        if (node.k === 'sym') {
          node = this.makeSym([], node.name + "'", null, null, { from: node.span.from, to: t.to });
        } else {
          node = { k: 'op', op: 'T', args: [node], span: { from: node.span.from, to: t.to } };
        }
        continue;
      }
      if (t.type === 'op' && t.value === '!') {
        this.pos++;
        const span = { from: node.span.from, to: t.to };
        // the factorial of a number is a number; 18! is the last exact one
        if (node.k === 'num' && node.value.d === 1 && node.value.n >= 0 && node.value.n <= 18) {
          let value = 1;
          for (let i = 2; i <= node.value.n; i++) value *= i;
          node = { k: 'num', value: rat(value), span };
        } else {
          node = { k: 'call', fn: 'factorial', args: [node], span };
        }
        continue;
      }
      return node;
    }
  }

  private parsePrimary(): Node {
    const t = this.cur;
    switch (t.type) {
      case 'num': {
        this.pos++;
        return { k: 'num' as const, value: ratFromDecimal(t.value), span: { from: t.from, to: t.to } };
      }
      case 'ident': {
        this.pos++;
        // a run of letters is a product of single letter symbols, unless it
        // names a function: "cuv^\top" is c times u times v transpose
        if (t.value.length > 1 && !this.isFnName(t.value)) {
          const parts: Node[] = [];
          for (let i = 0; i < t.value.length; i++) {
            const ch = t.value[i];
            const sym = this.makeSym([], ch, null, null, { from: t.from + i, to: t.from + i + 1 });
            // the scripts belong to the last letter of the run
            parts.push(i === t.value.length - 1 ? this.applyScripts(sym, [], ch) : sym);
          }
          return parts.reduce((a, b) => ({
            k: 'op' as const,
            op: 'mul' as const,
            args: [a, b],
            span: { from: a.span.from, to: b.span.to },
          }));
        }
        if (t.value === 'e' && this.kind() === 'sup') {
          // e^x is exp(x)
          this.pos++;
          const sup = this.readSuperscript();
          const inner = new Parser(sup.tokens, '', this.opts).parseExpression();
          return { k: 'call', fn: 'exp', args: [inner], span: { from: t.from, to: sup.span.to } };
        }
        // `tr[A B]`, `log 6` and `det^2(A)`: a function the engine knows is
        // never a variable of that name
        if (t.value.length > 1 && t.value !== 'sigma' && DEFAULT_FUNCTIONS.has(t.value) && !this.isDeclared(t.value)) {
          return this.parseFunction(t.value, t.from);
        }
        const sym = this.makeSym([], t.value, null, null, { from: t.from, to: t.to });
        const scripted = this.applyScripts(sym, [], t.value);
        // d^2(f, g) is a function with a square on its name, not a product
        // of d squared and a group. The same shape reads H^2(...)
        const power =
          scripted.k === 'op' && scripted.op === 'pow' && scripted.args[0]?.k === 'sym' ? scripted : null;
        const scriptedName = scripted.k === 'sym' ? scripted.name : power?.args[0]?.k === 'sym' ? power.args[0].name : '';
        // a name the derivation defined as a function is a call, not a
        // product, even though it is also a value
        const fIsFn = this.opts.knownFns?.has(scriptedName);
        if (
          this.kind() === 'lparen' &&
          (scripted.k === 'sym' || power) &&
          (!this.opts.knownValues?.has(scriptedName) || fIsFn) &&
          this.looksLikeCall(t.value)
        ) {
          // A lowercase name with parentheses is a function call, even when
          // SAMOSA does not know the function. A capital name is a matrix, so
          // A(B) is a product, the way the notation reads.
          const wasDivergence = this.inDivergence;
          this.inDivergence = DIVERGENCES.has(plainName(t.value));
          const { args, unknown } = this.parseArgs();
          this.inDivergence = wasDivergence;
          const call = this.makeCall(t.value, t.from, args, unknown);
          const exponent = power?.args[1];
          if (!exponent) return call;
          return { k: 'op', op: 'pow', args: [call, exponent], span: { from: call.span.from, to: call.span.to } };
        }
        return scripted;
      }
      case 'lparen':
        return this.parseParenthesized();
      case 'lbrace': {
        return this.parseGroupAsExpression();
      }
      case 'op':
        if (t.value === '*') {
          // a star with nothing after it, as in f^*, is a label
          if (!this.startsOperand()) {
            this.pos++;
            return { k: 'raw', text: 'a star', span: { from: t.from, to: t.to } };
          }
          this.pos++;
          const right = this.parseUnary();
          return {
            k: 'op',
            op: 'mul',
            args: [
              { k: 'num', value: { n: 1, d: 1 }, span: { from: t.from, to: t.to } },
              right,
            ],
            span: { from: t.from, to: right.span.to },
          };
        }
        if (
          t.value === '.' &&
          this.tokens[this.pos + 1]?.type === 'op' &&
          this.tokens[this.pos + 1]?.value === '.' &&
          this.tokens[this.pos + 2]?.type === 'op' &&
          this.tokens[this.pos + 2]?.value === '.'
        ) {
          const last = this.tokens[this.pos + 2];
          this.pos += 3;
          return { k: 'raw', text: 'an ellipsis', span: { from: t.from, to: last.to } };
        }
        if (t.value === '.') {
          // the evaluation bar of \left. ... \right|_{x=a}
          this.pos++;
          return { k: 'raw', text: 'an evaluation bar', span: { from: t.from, to: t.to } };
        }
        break;
      case 'lbrack':
        return this.parseBareBracket();
      case 'cmd':
        return this.parseCommand();
      case 'csym':
        if (t.value === '\\|') return this.parseNorm();
        if (t.value === '|') return this.parseBars();
        if (t.value === '\\') {
          this.pos++;
          return { k: 'raw', text: 'line break', span: { from: t.from, to: t.to } };
        }
        // An unknown control symbol, usually an author macro such as \*: it
        // is named rather than guessed at, and the row is left unchecked.
        this.pos++;
        return { k: 'raw', text: `\\${t.value}`, span: { from: t.from, to: t.to } };
      case 'begin':
        return this.parseMatrixEnv();
      default:
        break;
    }
    throw new ParseFailure(`unexpected ${describeToken(t)}`, { from: t.from, to: t.to });
  }

  /** A parenthesised expression, a tuple, or a condition. */
  private parseParenthesized(): Node {
    const open = this.expect('lparen', '(');
    return this.parseDelimited(open, 'rparen', ')');
  }

  /** A bracketed expression, a tuple, or an expectation argument. */
  private parseBracketed(): Node {
    const open = this.expect('lbrack', '[');
    return this.parseDelimited(open, 'rbrack', ']');
  }

  /** One expression inside a group, stopped before a conditional bar. */
  private parseGroupExpression(): Node {
    const was = this.stopAtBar;
    this.stopAtBar = true;
    try {
      return this.parseExpression();
    } finally {
      this.stopAtBar = was;
    }
  }

  /**
   * Reads a delimited group.
   *
   * A group can hold a list, `(a, b)`, or a condition, `(x \mid y)`. Neither
   * is an expression of its own, so both become one named unknown instead of
   * a parse error.
   */
  private parseDelimited(
    open: Token,
    closeType: 'rparen' | 'rbrack' | 'rbrace',
    closeText: string,
  ): Node {
    const condition = this.groupRelation();
    if (condition) {
      const close = this.tokens[condition.close];
      this.pos = condition.close + 1;
      return { k: 'raw', text: 'a relation inside a group', span: { from: open.from, to: close.to } };
    }
    const parts: Node[] = [];
    if (this.kind() !== closeType) {
      parts.push(this.parseGroupExpression());
      while (this.kind() === 'comma' || this.kind() === 'semi') {
        this.pos++;
        parts.push(this.parseGroupExpression());
      }
      // A bar after the first part is a condition. The product rule was told
      // to stop at it, so it is still here to be named.
      if (this.kind() === 'csym' && (this.cur.value === '|' || this.cur.value === '\\|')) {
        this.pos++;
        this.skipToClose(closeType);
        if (this.kind() === closeType) {
          const close = this.cur;
          this.pos++;
          return { k: 'raw', text: 'a relation inside a group', span: { from: open.from, to: close.to } };
        }
        return { k: 'raw', text: 'an unclosed group', span: { from: open.from, to: open.to } };
      }
    }
    // `\left\{ ... \right.` closes the visible left brace with an invisible
    // right one. The tokenizer has already dropped the invisible delimiter,
    // so the group ends at the end of the side.
    if (this.kind() === 'eof' || this.kind() === 'end') {
      const last = this.tokens[Math.max(0, this.pos - 1)] ?? open;
      return { k: 'raw', text: 'an unclosed group', span: { from: open.from, to: last.to } };
    }
    const close = this.expect(closeType, closeText);
    if (parts.length > 1) {
      return { k: 'raw', text: 'a list', span: { from: open.from, to: close.to } };
    }
    if (!parts.length) {
      return { k: 'raw', text: 'an empty group', span: { from: open.from, to: close.to } };
    }
    return { ...parts[0], span: { from: open.from, to: close.to } };
  }

  /**
   * Finds a relation inside the group that starts at the previous token.
   *
   * A condition such as `(M > \sqrt{n})` or a set such as `\{x : x = 1\}`
   * is not an expression SAMOSA can evaluate, but it is not a parse error
   * either. The whole group becomes one named unknown.
   */
  private groupRelation(): { close: number } | null {
    const open = this.tokens[this.pos - 1];
    if (!open) return null;
    const stack: Array<Token['type']> = [
      open.type === 'lparen' ? 'rparen' : open.type === 'lbrack' ? 'rbrack' : 'rbrace',
    ];
    for (let i = this.pos; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (t.type === 'lparen') stack.push('rparen');
      else if (t.type === 'lbrack') stack.push('rbrack');
      else if (t.type === 'lbrace') stack.push('rbrace');
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        if (stack[stack.length - 1] !== t.type) return null;
        stack.pop();
        if (!stack.length) {
          return findRelations(this.tokens.slice(this.pos, i)).length ? { close: i } : null;
        }
      }
    }
    return null;
  }

  private parseGroupAsExpression(): Node {
    const open = this.expect('lbrace', '{');
    return this.parseDelimited(open, 'rbrace', '}');
  }

  private parseBareBracket(): Node {
    return this.parseBracketed();
  }

  /**
   * The end of a call.
   *
   * The closing bracket is part of the call, so the span of the call has to
   * cover it: an edit over the call replaces the whole of it.
   */
  private closingParen(fallback: number, args: Node[]): number {
    const last = this.tokens[this.pos - 1];
    if (last && (last.type === 'rparen' || last.type === 'rbrack')) return last.to;
    return args.at(-1)?.span.to ?? fallback;
  }

  private parseArgs(close: 'rparen' | 'rbrack' = 'rparen'): { args: Node[]; unknown: string | null } {
    this.pos++; // the opening bracket, which the caller saw
    const closeText = close === 'rparen' ? ')' : ']';
    const args: Node[] = [];
    let unknown: string | null = null;
    if (this.kind() !== close) {
      for (;;) {
        args.push(this.parseArgExpression());
        // P(X \neq Y) and f(x = 1): a relation inside the arguments is a
        // condition, not something the engine can evaluate. The call is
        // named and left unchecked.
        if (this.atRelation()) {
          this.skipToClose(close);
          this.expect(close, closeText);
          unknown ??= 'a relation inside a group';
          return { args, unknown };
        }
        if (this.kind() === 'comma' || this.kind() === 'semi') {
          this.pos++;
          continue;
        }
        // In a divergence the double bar separates the two distributions:
        // D(P||Q) is a distance, not a norm of P. The same goes for the
        // conditioning bar of a conditional expectation.
        if (this.kind() === 'csym' && this.cur.value === '\\|' && this.inDivergence) {
          this.pos++;
          args.push(this.parseArgExpression());
          if (this.kind() === 'comma' || this.kind() === 'semi') {
            this.pos++;
            continue;
          }
          break;
        }
        // p(x \mid y) and N(x \mid \mu, \Sigma): the bar is the condition,
        // and the call is not one the engine can evaluate.
        if (this.kind() === 'csym' && this.cur.value === '|') {
          this.pos++;
          unknown = 'a conditional distribution';
          args.push(this.parseArgExpression());
          if (this.atRelation()) {
            this.skipToClose(close);
            this.expect(close, closeText);
            return { args, unknown };
          }
          if (this.kind() === 'comma' || this.kind() === 'semi') {
            this.pos++;
            continue;
          }
          break;
        }
        break;
      }
    }
    this.expect(close, closeText);
    return { args, unknown };
  }

  /**
   * One argument of a call.
   *
   * The bar is the separator of a conditional, so the product rule must not
   * swallow it as the start of another absolute value.
   */
  private parseArgExpression(): Node {
    const was = this.stopAtBar;
    this.stopAtBar = true;
    try {
      return this.parseExpression();
    } finally {
      this.stopAtBar = was;
    }
  }

  /** Is the next token a relation that the expression parser stopped at? */
  private atRelation(): boolean {
    const t = this.cur;
    if (t.type === 'op' && (t.value === '=' || t.value === '<' || t.value === '>' || t.value === ':')) return true;
    return t.type === 'cmd' && RELATION_COMMANDS[t.value] !== undefined;
  }

  /** Moves to the closing delimiter of the group being read. */
  private skipToClose(close: 'rparen' | 'rbrack' | 'rbrace'): void {
    let depth = 0;
    for (; this.pos < this.tokens.length; this.pos++) {
      const t = this.tokens[this.pos];
      if (t.type === 'lparen' || t.type === 'lbrack' || t.type === 'lbrace') depth++;
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        if (depth === 0 && t.type === close) return;
        if (depth > 0) depth--;
      }
    }
  }

  /**
   * A call, unless its arguments hold a conditional bar. The engine has no
   * model of a conditional distribution, so the row is read and left
   * unchecked with that reason rather than guessed at.
   */
  private makeCall(fn: string, from: number, args: Node[], unknown: string | null): Node {
    const span = { from, to: this.closingParen(from, args) };
    if (unknown) return { k: 'raw', text: unknown, span };
    return { k: 'call', fn, args, span };
  }

  /** Is this name a value of the derivation: declared, or defined by a row above? */
  private isDeclared(name: string): boolean {
    return this.opts.knownValues?.has(name) ?? false;
  }

  /** Does the parenthesis that starts here hold a list or a condition, the way only a call does? */
  private groupHasSeparator(): boolean {
    let depth = 0;
    for (let i = this.pos; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (t.type === 'lparen' || t.type === 'lbrack' || t.type === 'lbrace') depth++;
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        depth--;
        if (depth === 0) return false;
      } else if (depth === 1 && (t.type === 'comma' || t.type === 'semi' || (t.type === 'csym' && t.value === '|'))) {
        return true;
      }
    }
    return false;
  }

  /**
   * A function the engine knows, read from just after its name.
   *
   * It always takes an argument: `\log 6`, `\log|x|` and `\operatorname{tr}[A B]`
   * used to read the name as a variable, and the identities that are linear in
   * a variable, `\log 6 = 3 \log 2`, came back as checkmarks. Without brackets
   * the argument is the run of factors that follows, the way it is typeset:
   * `\log x y` is the log of the product, and a chip says so.
   */
  private parseFunction(fn: string, from: number): Node {
    const raw = (text: string): Node => ({ k: 'raw', text, span: { from, to: this.tokens[this.pos - 1]?.to ?? from } });
    let power: { value: { n: number; d: number }; span: Span } | null = null;
    let base: Node | null = null;
    while (this.kind() === 'sup' || this.kind() === 'sub') {
      if (this.kind() === 'sup') {
        this.pos++;
        const sup = this.readSuperscript();
        const kind = classifySuperscript(sup.text);
        // \sin^{-1} is the arcsine to one reader and the cosecant to another
        if (power || kind.kind !== 'power' || !/^\d+$/.test(kind.powerText)) {
          return raw(`the superscript of \\${fn} is not read; put it on the argument or on the whole call`);
        }
        power = { value: powerValue(kind.powerText), span: sup.span };
      } else {
        this.pos++;
        const sub = this.readSubscript();
        if (base || fn !== 'log') return raw(`the subscript of \\${fn} is not read`);
        base = new Parser(tokenize(sub.text), sub.text, this.opts).parseExpression();
      }
    }

    let call: Node;
    let note: string | undefined;
    if (this.kind() === 'lparen' || this.kind() === 'lbrack') {
      const { args, unknown } = this.parseArgs(this.kind() === 'lbrack' ? 'rbrack' : 'rparen');
      call = this.makeCall(fn, from, args, unknown);
    } else {
      if (!this.startsOperand()) return raw(`\\${fn} without an argument`);
      let arg = this.parsePostfix();
      let factors = 1;
      while (this.startsOperand() && !this.endsArgument()) {
        const next = this.parsePostfix();
        arg = { k: 'op', op: 'mul', args: [arg, next], span: { from: arg.span.from, to: next.span.to } };
        factors++;
      }
      if (factors > 1) note = `the argument of \\${fn} is read as the whole product after it; use brackets to be sure`;
      else if (this.kind() === 'lparen') note = `the argument of \\${fn} is read as ending before the bracket; use brackets to be sure`;
      call = { k: 'call', fn, args: [arg], span: { from, to: arg.span.to } };
    }
    if (call.k === 'raw') return call;
    if (base) {
      const denominator: Node = { k: 'call', fn: 'log', args: [base], span: base.span };
      call = { k: 'op', op: 'div', args: [call, denominator], span: call.span };
    }
    if (power) call = makePower(call, power.value, power.span, call.span);
    return note ? { ...call, note } : call;
  }

  /** What ends the unbracketed argument of a function: a bracket, or another operator. */
  private endsArgument(): boolean {
    const t = this.cur;
    if (t.type === 'lparen' || t.type === 'lbrack') return true;
    if (t.type === 'ident') return t.value.length > 1 && this.isFnName(t.value);
    return t.type === 'cmd' && (DEFAULT_FUNCTIONS.has(t.value) && t.value !== 'sigma' || ARGUMENT_ENDS.has(t.value));
  }

  private parseCommand(): Node {
    const t = this.cur;
    const name = t.value;

    switch (name) {
      case 'binom':
      case 'dbinom':
      case 'tbinom': {
        this.pos++;
        const { num, den } = this.readFractionParts();
        const args = [num, den].map(({ text }) => new Parser(tokenize(text), text, this.opts).parseExpression());
        return { k: 'call', fn: 'binom', args, span: { from: t.from, to: den.span.to } };
      }
      case 'frac':
      case 'dfrac':
      case 'tfrac': {
        this.pos++;
        const parts = this.readFractionParts();
        const numTokens = tokenize(parts.num.text);
        const denTokens = tokenize(parts.den.text);
        const numIsPartial = numTokens[0]?.type === 'cmd' && numTokens[0].value === 'partial';
        const denIsPartial = denTokens[0]?.type === 'cmd' && denTokens[0].value === 'partial';
        // \frac{\partial}{\partial \beta} is an operator whose operand is
        // the expression that follows, like \nabla: read it, do not crash
        // on the empty numerator (it used to die with "unexpected end of
        // input")
        if (numIsPartial && denIsPartial && Parser.tokensAfterPartial(numTokens).length === 0) {
          return this.parseDerivativeOperator(t, numTokens, denTokens);
        }
        return this.parseFraction(parts.num, parts.den, { from: t.from, to: parts.den.span.to }, numTokens, denTokens);
      }
      case 'sqrt': {
        this.pos++;
        // the optional index: \sqrt[3]{8} is the cube root
        let index: Node | null = null;
        if (this.kind() === 'lbrack') {
          this.pos++;
          index = this.parseExpression();
          this.expect('rbrack', ']');
        }
        const arg = this.kind() === 'lbrace' ? this.parseGroupAsExpression() : this.parsePrimary();
        // only the index 2 is the root SAMOSA can evaluate (review 4.5):
        // any other index is named, never silently read as a square root
        if (index) {
          const two = index.k === 'num' && index.value.n === 2 && index.value.d === 1;
          // a whole index k is the power 1/k: \sqrt[3]{8} is 8^{1/3}
          if (!two && index.k === 'num' && index.value.d === 1 && index.value.n > 0) {
            const span = { from: t.from, to: this.closingParen(t.to, [arg]) };
            const exponent: Node = { k: 'num', value: rat(1, index.value.n), span: index.span };
            return { k: 'op', op: 'pow', args: [arg, exponent], span };
          }
          if (!two) {
            const reason = 'the root with a symbolic index is not read; only a whole number index is';
            return {
              k: 'raw',
              text: reason,
              span: { from: t.from, to: this.closingParen(t.to, [arg]) },
            };
          }
        }
        return { k: 'call', fn: 'sqrt', args: [arg], span: { from: t.from, to: this.closingParen(t.to, [arg]) } };
      }
      case 'nabla': {
        this.pos++;
        return this.parseDerivativeAfterNabla(t);
      }
      case 'partial': {
        this.pos++;
        return this.parseDerivativeAfterPartial(t);
      }
      case 'sum':
      case 'prod': {
        this.pos++;
        return this.parseBigOp(t);
      }
      case 'langle':
      case 'rangle': {
        this.pos++;
        if (name === 'langle') {
          const a = this.parseExpression();
          if (this.kind() !== 'comma') {
            // an angle bracket with a single argument is not an inner product
            const close = this.expect('cmd', '\\rangle');
            return { k: 'raw', text: 'an angle bracket with one argument', span: { from: t.from, to: close.to } };
          }
          this.pos++;
          const b = this.parseExpression();
          const close = this.expect('cmd', '\\rangle');
          return { k: 'op', op: 'inner', args: [a, b], span: { from: t.from, to: close.to } };
        }
        break;
      }
      case 'mathrm':
      case 'operatorname':
      case 'mathsf':
      case 'mathtt': {
        this.pos++;
        // \operatorname* is the starred form: the limits go above and below,
        // which changes nothing about what the name means.
        if (name === 'operatorname' && this.kind() === 'op' && this.cur.value === '*') this.pos++;
        // \mathrm{d} and \mathrm d are both common
        const g =
          this.kind() === 'lbrace'
            ? this.rawGroupText()
            : (() => {
                const t = this.cur;
                this.pos++;
                return { text: t.type === 'cmd' ? `\\${t.value}` : t.value, span: { from: t.from, to: t.to } };
              })();
        const text = g.text.trim();
        if (text === 'd') {
          const arg = this.parsePrimary();
          return {
            k: 'deriv',
            f: arg,
            wrt: [],
            order: 1,
            form: 'diff',
            span: { from: t.from, to: this.closingParen(t.to, [arg]) },
          };
        }
        const lower = text.toLowerCase();
        // `\operatorname{tr} A` and `\operatorname{tr}[A B]` are the trace,
        // not a symbol called tr; `\operatorname{Var}[x]` is an expectation
        const expectation = lower === 'e' || ((lower === 'var' || lower === 'cov') && this.kind() === 'lbrack');
        if (!expectation && lower !== 'sigma' && DEFAULT_FUNCTIONS.has(lower) && !this.isDeclared(lower)) {
          return this.parseFunction(lower, t.from);
        }
        if (this.kind() === 'lparen') {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(text.toLowerCase(), t.from, args, unknown);
        }
        const sym = this.makeSym([name], text, null, null, { from: t.from, to: g.span.to });
        const scripted = this.applyScripts(sym, [name], text);
        if (text.toLowerCase() === 'e' || text.toLowerCase() === 'var' || text.toLowerCase() === 'cov') {
          if (this.kind() === 'lbrack') {
            return this.finishExpectation({ from: t.from, to: g.span.to }, text.toLowerCase());
          }
          return scripted;
        }
        // an operator the engine does not know, with an operand after it, is
        // a function it cannot evaluate: as a symbol, rank(2A) = 2 rank(A)
        if (scripted.k === 'sym' && text.length > 1 && !this.isDeclared(scripted.name) && !this.isDeclared(text) && this.startsOperand()) {
          return { k: 'raw', text: `the operator ${text} is not read`, span: scripted.span };
        }
        return scripted;
      }
      case 'mathbb': {
        this.pos++;
        const g =
          this.kind() === 'lbrace'
            ? this.rawGroupText()
            : (() => {
                const t = this.cur;
                this.pos++;
                return { text: t.type === 'cmd' ? `\\${t.value}` : t.value, span: { from: t.from, to: t.to } };
              })();
        const base = g.text.trim();
        const sym = this.makeSym(['mathbb'], base, null, null, { from: t.from, to: g.span.to });
        if (base === 'E' || base === 'V') {
          return this.finishExpectation({ from: t.from, to: g.span.to }, base === 'E' ? 'E' : 'Var');
        }
        // \mathbb{P}(A \mid B) is a probability, and the bar in its argument
        // makes it a conditional one, not a product of sets.
        if (base === 'P' && this.kind() === 'lparen') {
          const { args, unknown } = this.parseArgs();
          return this.makeCall('P', t.from, args, unknown);
        }
        return this.applyScripts(sym, ['mathbb'], base);
      }
      case 'det':
      case 'exp':
      case 'log':
      case 'ln':
      case 'sin':
      case 'cos':
      case 'tan':
      case 'tanh':
      case 'sigmoid':
      case 'sigma':
      case 'relu':
      case 'softmax':
      case 'conj': {
        this.pos++;
        if (name === 'sigma') {
          // \sigma on its own is the standard deviation, and so is a declared one
          if (this.kind() !== 'lparen' || this.isDeclared('\\sigma')) {
            const sym = this.makeSym([], '\\sigma', null, null, { from: t.from, to: t.to });
            return this.applyScripts(sym, [], '\\sigma');
          }
          return this.parseFunction('sigmoid', t.from);
        }
        return this.parseFunction(name, t.from);
      }
      case 'text': {
        this.pos++;
        const g = this.rawGroupText();
        return { k: 'raw', text: g.text, span: { from: t.from, to: g.span.to } };
      }
      default:
        break;
    }

    if (GREEK.has(name) || SYMBOL_COMMANDS.has(name)) {
      this.pos++;
      const sym = this.makeSym([], `\\${name}`, null, null, { from: t.from, to: t.to });
      const scripted = this.applyScripts(sym, [], `\\${name}`);
      const power =
        scripted.k === 'op' && scripted.op === 'pow' && scripted.args[0]?.k === 'sym' ? scripted : null;
      const scriptedName = scripted.k === 'sym' ? scripted.name : `\\${name}`;
      // `\lambda (A + B)` is a product when \lambda is a value, and an
      // undeclared coefficient is read as one, with a chip
      const factor =
        !this.opts.knownFns?.has(scriptedName) &&
        (this.isDeclared(scriptedName) || (COEFFICIENTS.has(name) && !this.groupHasSeparator()));
      if (factor && this.kind() === 'lparen' && !this.isDeclared(scriptedName)) {
        return { ...scripted, note: `\\${name}(...) is read as a product; declare \\${name} as a function if it is one` };
      }
      if (this.kind() === 'lparen' && !factor && (scripted.k === 'sym' || power)) {
        const { args, unknown } = this.parseArgs();
        const call = this.makeCall(`\\${name}`, t.from, args, unknown);
        const exponent = power?.args[1];
        if (!exponent) return call;
        return { k: 'op', op: 'pow', args: [call, exponent], span: { from: call.span.from, to: call.span.to } };
      }
      return scripted;
    }

    if (ACCENTS.has(name)) {
      const accentSpan = { from: t.from, to: t.to };
      this.pos++;
      const base = this.parseAccentBase(name, accentSpan);
      if (base.k === 'sym' && this.kind() === 'lparen') {
        const density = base.name.match(/^\\mathcal([NU])$/);
        if (density) {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(
            density[1] === 'N' ? 'normalDensity' : 'uniformDensity',
            base.span.from,
            args,
            unknown,
          );
        }
        // an accented lowercase name with parentheses is still a call:
        // \hat{l}(f, y) is a loss, not a product of a hat and a group.
        // A capital name stays a matrix product.
        const plain = base.name.startsWith(`\\${name}`) ? base.name.slice(name.length + 1) : plainName(base.name);
        if ((!this.opts.knownValues?.has(base.name) || this.opts.knownFns?.has(base.name)) && this.looksLikeCall(plain)) {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(base.name, base.span.from, args, unknown);
        }
      }
      return base;
    }

    if (name === 'begin') {
      return this.parseMatrixEnv();
    }

    // A macro the paper defined, but SAMOSA does not know, is named.
    // unknown command
    this.pos++;
    return { k: 'raw', text: `unknown macro \\${name}`, span: { from: t.from, to: t.to } };
  }

  /** Reads the base of an accent: a letter, a single symbol, or a one item group. */
  private parseAccentBase(accent: string, accentSpan: Span): Node {
    let baseLatex: string;
    // the span starts at the accent, so the whole symbol is covered
    let span: Span = { from: accentSpan.from, to: accentSpan.to };
    let accents: string[] = [];

    if (this.kind() === 'ident') {
      const t = this.cur;
      this.pos++;
      baseLatex = t.value;
      span = { from: accentSpan.from, to: t.to };
    } else if (this.kind() === 'lbrace') {
      const g = this.rawGroupText();
      span = { from: accentSpan.from, to: g.span.to };
      const inner = new Parser(tokenize(g.text), g.text, this.opts);
      const node = inner.parsePrimary();
      if (node.k === 'sym') {
        baseLatex = node.name;
        span = { from: g.span.from, to: g.span.to };
      } else {
        // \bar{...} over something that is not a symbol
        return { k: 'raw', text: `\\${accent}{...}`, span };
      }
    } else if (this.kind() === 'cmd') {
      // \bar\mathbb{R} and \bar\Sigma
      if (GREEK.has(this.cur.value) || SYMBOL_COMMANDS.has(this.cur.value)) {
        const t = this.cur;
        this.pos++;
        baseLatex = `\\${t.value}`;
        span = { from: accentSpan.from, to: t.to };
      } else {
        const sub = this.parseCommand();
        if (sub.k === 'sym') {
          baseLatex = sub.name;
          span = { from: sub.span.from, to: sub.span.to };
        } else {
          return { k: 'raw', text: `\\${accent}{...}`, span };
        }
      }
    } else {
      const t = this.cur;
      this.pos++;
      baseLatex = t.value;
      span = { from: accentSpan.from, to: t.to };
    }

    // stacking accents, such as \bar{\hat{x}}
    if (baseLatex.startsWith('\\') && GLYPH_ACCENTS.has(baseLatex.slice(1).split('{')[0])) {
      const innerAccent = baseLatex.slice(1).split('{')[0];
      const rest = baseLatex.slice(1 + innerAccent.length).replace(/^\{|\}$/g, '');
      accents = [innerAccent];
      baseLatex = rest;
    }

    const sym = this.makeSym([accent], baseLatex, null, null, span);
    const scripted = this.applyScripts(sym, [accent, ...accents], baseLatex);
    return scripted;
  }

  /** \frac{...}{...}: either an ordinary fraction or a derivative. */
  private parseFraction(
    num: { text: string; span: Span },
    den: { text: string; span: Span },
    span: Span,
    numTokens?: Token[],
    denTokens?: Token[],
  ): Node {
    numTokens ??= tokenize(num.text);
    denTokens ??= tokenize(den.text);
    const numIsPartial = numTokens[0]?.type === 'cmd' && numTokens[0].value === 'partial';
    const denIsPartial = denTokens[0]?.type === 'cmd' && denTokens[0].value === 'partial';

    if (numIsPartial || denIsPartial) {
      return this.buildDerivative(numTokens, denTokens, span);
    }

    const numParser = new Parser(numTokens, num.text, this.opts);
    const denParser = new Parser(denTokens, den.text, this.opts);
    const numerator = numParser.parseExpression();
    const denominator = denParser.parseExpression();
    return {
      k: 'op',
      op: 'div',
      args: [numerator, denominator],
      span,
    };
  }

  /** Builds a derivative node from a numerator and denominator token slice. */
  private buildDerivative(numTokens: Token[], denTokens: Token[], span: Span): Node {
    let order: 1 | 2 = 1;
    let numStart = 0;
    if (numTokens[0]?.value === 'partial') {
      numStart = 1;
      if (numTokens[numStart]?.type === 'sup') {
        const text = numTokens[numStart + 1]?.value ?? '';
        if (text === '2') order = 2;
        numStart += 2;
      }
    }
    const numParser = new Parser(numTokens.slice(numStart), '', this.opts);
    const f = numParser.parseExpression();

    const { wrt, denOrder } = this.readWrt(denTokens);

    if (order === 1 && denOrder === 2) order = 2;

    const form: 'grad' | 'jac' | 'hess' | 'diff' = order === 2 ? 'hess' : 'grad';
    return { k: 'deriv', f, wrt, order, form, span };
  }

  /**
   * The derivative operator written as a fraction, `\frac{\partial}{\partial
   * \beta}`: its operand is the expression that follows, the way `\nabla`
   * works.
   */
  private parseDerivativeOperator(
    t: Token,
    numTokens: Token[],
    denTokens: Token[],
  ): Node {
    let order: 1 | 2 = 1;
    if (numTokens[0]?.value === 'partial' && numTokens[1]?.type === 'sup') {
      const text = numTokens[2]?.value ?? '';
      if (text === '2') order = 2;
    }
    const { wrt, denOrder } = this.readWrt(denTokens);
    if (order === 1 && denOrder === 2) order = 2;
    // the operand is the rest of this side of the row, the way physics
    // papers write it: \frac{\partial}{\partial \beta} J + y is d/dbeta of
    // J + y. The row parser never feeds it the \&= and beyond.
    const f = this.parseExpression();
    return {
      k: 'deriv',
      f,
      wrt,
      order,
      form: order === 2 ? 'hess' : 'grad',
      span: { from: t.from, to: f.span.to },
    };
  }

  /** The symbols a derivative is taken with respect to, from `\partial \beta \Sigma`. */
  private readWrt(denTokens: Token[]): { wrt: Node[]; denOrder: 1 | 2 } {
    const wrt: Node[] = [];
    let denOrder: 1 | 2 = 1;
    let i = 0;
    while (i < denTokens.length) {
      const t = denTokens[i];
      if (t.type === 'cmd' && t.value === 'partial') {
        i++;
        // the symbol may carry scripts
        let nameEnd = i;
        let text = '';
        if (denTokens[i]?.type === 'ident') {
          text = denTokens[i].value;
          nameEnd = i + 1;
        } else if (
          denTokens[i]?.type === 'cmd' &&
          (GREEK.has(denTokens[i].value) || SYMBOL_COMMANDS.has(denTokens[i].value))
        ) {
          // the way the row parser names it: the command with its backslash,
          // so a Greek symbol in the denominator is the same symbol the row
          // carries, and the engine can find a value for it
          text = `\\${denTokens[i].value}`;
          nameEnd = i + 1;
        } else if (denTokens[i]?.type === 'lbrace') {
          let depth = 1;
          let j = i + 1;
          while (j < denTokens.length && depth > 0) {
            if (denTokens[j].type === 'lbrace') depth++;
            if (denTokens[j].type === 'rbrace') {
              depth--;
              if (depth === 0) break;
            }
            j++;
          }
          text = renderTokens(denTokens.slice(i + 1, j));
          nameEnd = j;
        }
        // scripts on the denominator symbol
        let sub: string | null = null;
        let k = nameEnd;
        while (k < denTokens.length && (denTokens[k].type === 'sub' || denTokens[k].type === 'sup')) {
          if (denTokens[k].type === 'sub') {
            k++;
            if (denTokens[k]?.type === 'lbrace') {
              let depth = 1;
              let j = k + 1;
              while (j < denTokens.length && depth > 0) {
                if (denTokens[j].type === 'lbrace') depth++;
                if (denTokens[j].type === 'rbrace') {
                  depth--;
                  if (depth === 0) break;
                }
                j++;
              }
              sub = renderTokens(denTokens.slice(k + 1, j));
              k = j + 1;
            } else if (denTokens[k]) {
              sub = denTokens[k].value;
              k += 1;
            }
          } else {
            // a superscript on the denominator symbol
            const sup = denTokens[k + 1];
            const supText = sup?.value ?? '';
            if (supText === '2') denOrder = 2;
            k += 2;
          }
        }
        wrt.push({
          k: 'sym',
          name: sub ? `${text}_${sub}` : text,
          display: toDisplay(sub ? `${text}_${sub}` : text),
          span: { from: t.from, to: k > 0 ? denTokens[Math.min(k, denTokens.length) - 1].to : t.to },
        });
        i = k;
        continue;
      }
      i++;
    }

    if (wrt.length >= 2) denOrder = 2;
    return { wrt, denOrder };
  }

  private parseDerivativeAfterNabla(t: Token): Node {
    const wrt: Node[] = [];
    if (this.kind() === 'sub') {
      this.pos++;
      const s = this.readSubscript();
      wrt.push({ k: 'sym', name: s.text, display: toDisplay(s.text), span: s.span });
    }
    let order: 1 | 2 = 1;
    if (this.kind() === 'sup') {
      this.pos++;
      const sup = this.readSuperscript();
      if (sup.text === '2') order = 2;
    }
    const f = this.parsePrimary();
    return {
      k: 'deriv',
      f,
      wrt,
      order,
      form: order === 2 ? 'hess' : 'grad',
      span: { from: t.from, to: f.span.to },
    };
  }

  private parseDerivativeAfterPartial(t: Token): Node {
    const f = this.parsePrimary();
    return {
      k: 'deriv',
      f,
      wrt: [],
      order: 1,
      form: 'grad',
      span: { from: t.from, to: f.span.to },
    };
  }

  private finishExpectation(span: Span, kind: string): Node {
    let over: string[] = [];
    let idxText: string | null = null;
    if (this.kind() === 'sub') {
      this.pos++;
      const s = this.readSubscript();
      idxText = s.text;
    }
    if (idxText) {
      const m = idxText.match(/([A-Za-z]+)\s*~/);
      if (m) over = [m[1]];
    }
    const op: 'E' | 'Var' | 'Cov' = kind === 'var' ? 'Var' : kind === 'cov' ? 'Cov' : 'E';
    if (this.kind() === 'lbrack') {
      this.pos++;
      const args: Node[] = [];
      if (this.kind() !== 'rbrack') {
        for (;;) {
          args.push(this.parseArgExpression());
          if (this.atRelation()) {
            this.skipToClose('rbrack');
            const close = this.expect('rbrack', ']');
            return { k: 'raw', text: 'a relation inside a group', span: { from: span.from, to: close.to } };
          }
          if (this.kind() === 'comma') {
            this.pos++;
            continue;
          }
          // E[X \mid Y] is read, but the engine has no model of a conditional
          // distribution, so it is left unchecked with that reason.
          if (this.kind() === 'csym' && this.cur.value === '|') {
            this.pos++;
            for (;;) {
              args.push(this.parseArgExpression());
              if (this.atRelation()) {
                this.skipToClose('rbrack');
                const close = this.expect('rbrack', ']');
                return { k: 'raw', text: 'a conditional expectation', span: { from: span.from, to: close.to } };
              }
              if (this.kind() === 'comma') {
                this.pos++;
                continue;
              }
              break;
            }
            const close = this.expect('rbrack', ']');
            return { k: 'raw', text: 'a conditional expectation', span: { from: span.from, to: close.to } };
          }
          break;
        }
      }
      const close = this.expect('rbrack', ']');
      return { k: 'expect', op, args, over, span: { from: span.from, to: close.to } };
    }
    return { k: 'raw', text: 'expectation without an argument list', span };
  }

  private parseBigOp(t: Token): Node {
    let idx = 'i';
    let idxTail: string[] = [];
    let lo: Node | null = null;
    let hi: Node | null = null;

    if (this.kind() === 'sub') {
      this.pos++;
      // `\\sum_{k=1}^K` and `\\sum_k` are both written. A subscript without
      // braces is one token, not a parse error.
      const g = this.readGroupOrToken();
      const m = g.text.match(/^\s*([A-Za-z]+)\s*=\s*(.*)$/);
      if (m) {
        idx = m[1];
        const loText = m[2];
        if (loText.trim()) {
          const p = new Parser(tokenize(loText), loText, this.opts);
          try {
            lo = p.parseExpression();
          } catch {
            lo = null;
          }
        }
      } else {
        // `\\sum_{ij}` is the double sum written as one operator: read it as
        // \\sum_i \\sum_j, each with the rest of the letters
        const multi = g.text.trim().match(/^([A-Za-z]{2,4})$/);
        if (multi) {
          const letters = multi[1].split('');
          idx = letters[0];
          idxTail = letters.slice(1);
        } else {
          idx = g.text.trim() || 'i';
        }
      }
    }
    if (this.kind() === 'sup') {
      this.pos++;
      const g = this.readGroupOrToken();
      const p = new Parser(tokenize(g.text), g.text, this.opts);
      try {
        hi = p.parseExpression();
      } catch {
        hi = null;
      }
    }
    let body = this.parseProduct();
    for (const extra of idxTail.reverse()) {
      body = { k: 'bigop', kind: t.value === 'sum' ? 'sum' : 'prod', idx: extra, lo: null, hi: null, body, span: body.span };
    }
    return {
      k: 'bigop',
      kind: t.value === 'sum' ? 'sum' : 'prod',
      idx,
      lo,
      hi,
      body,
      span: { from: t.from, to: body.span.to },
    };
  }

  /**
   * \begin{cases} value & condition \ ... \end{cases}, a piecewise function.
   *
   * Conditions have to be relations over scalars or an otherwise branch:
   * anything else is named and the row is left unchecked, which is honest.
   */
  private parseCases(t: Token): Node {
    const cases: Array<{ condition: Node | null; value: Node }> = [];
    let value: Node | null = null;
    let condition: Node | null = null;
    for (;;) {
      if (this.kind() === 'end' || this.kind() === 'eof') break;
      if (this.kind() === 'nl') {
        this.pos++;
        if (value !== null) cases.push({ condition, value });
        value = null;
        condition = null;
        continue;
      }
      if (this.kind() === 'amp') {
        this.pos++;
        condition = this.parseCaseCondition();
        continue;
      }
      const cell = this.parseExpression();
      if (value === null) value = cell;
      else value = cell;
    }
    if (value !== null) cases.push({ condition, value });
    const endTok = this.kind() === 'end' ? this.cur : null;
    if (endTok) this.pos++;
    return { k: 'piecewise', cases, span: { from: t.from, to: endTok ? endTok.to : t.to } };
  }

  /** The condition of a case: a relation, or the otherwise branch. */
  private parseCaseCondition(): Node | null {
    const t = this.cur;
    // \text{otherwise}, \mathrm{else} and friends: the case that catches
    // what nothing else did
    if (t.type === 'cmd' && (t.value === 'text' || t.value === 'mathrm' || t.value === 'mbox')) {
      this.pos++; // past the \text command itself
      const g = this.rawGroupText();
      if (/otherwise|else|default/i.test(g.text)) return null;
      throw new ParseFailure('a case condition SAMOSA does not read', { from: g.span.from, to: g.span.to });
    }
    const lhs = this.parseExpression();
    const rel = this.readRelationToken();
    const rhs = this.parseExpression();
    return { k: 'cond', lhs, relation: rel, rhs, span: { from: lhs.span.from, to: rhs.span.to } };
  }

  /** The relation token of a case condition. */
  private readRelationToken(): '=' | 'le' | 'ge' | 'lt' | 'gt' {
    const t = this.cur;
    const advance = (): void => {
      this.pos++;
    };
    if (t.type === 'op') {
      if (t.value === '=') return this.take(advance, '=');
      if (t.value === '<') return this.take(advance, 'lt');
      if (t.value === '>') return this.take(advance, 'gt');
    }
    if (t.type === 'cmd') {
      if (t.value === 'le' || t.value === 'leq' || t.value === 'leqq') return this.take(advance, 'le');
      if (t.value === 'ge' || t.value === 'geq' || t.value === 'geqq') return this.take(advance, 'ge');
      if (t.value === 'lt') return this.take(advance, 'lt');
      if (t.value === 'gt') return this.take(advance, 'gt');
    }
    throw new ParseFailure('a case condition is a relation', { from: t.from, to: t.to });
  }

  private take<T>(advance: () => void, value: T): T {
    advance();
    return value;
  }

  private parseMatrixEnv(): Node {
    const t = this.cur;
    this.pos++;
    const env = t.value;
    if (env === 'cases') {
      return this.parseCases(t);
    }
    // array and alignedat take a column specification before their rows.
    if ((env === 'array' || env === 'alignedat') && this.kind() === 'lbrace') {
      this.rawGroupText();
    }
    const rows: Node[][] = [];
    let row: Node[] = [];
    let blank = false;
    // a cell with nothing in it is a zero, the way a diagonal matrix is
    // written; dropped, the row was read as a shorter one
    let cellIsEmpty = true;
    const endCell = (): void => {
      if (cellIsEmpty) {
        const at = { from: this.cur.from, to: this.cur.from };
        row.push({ k: 'num', value: rat(0), span: at });
        blank = true;
      }
      cellIsEmpty = true;
    };
    while (this.kind() !== 'end' && this.kind() !== 'eof') {
      if (this.kind() === 'amp') {
        endCell();
        this.pos++;
        continue;
      }
      if (this.kind() === 'nl') {
        endCell();
        this.pos++;
        rows.push(row);
        row = [];
        continue;
      }
      cellIsEmpty = false;
      // A cases cell is often a condition, `x > 0` or `x \leq 0`, and not
      // an expression of its own. The whole cell is named and left
      // unchecked, so the environment still parses.
      if (this.startsRelation()) {
        row.push(this.skipCell());
        continue;
      }
      row.push(this.parseExpression());
      if (this.kind() === 'amp' || this.kind() === 'nl') continue;
      if (this.kind() === 'end' || this.kind() === 'eof') break;
      if (this.startsRelation()) {
        row.push(this.skipCell());
        continue;
      }
      // A comma after a cell is punctuation, not the end of the row.
      if (this.kind() === 'comma' || this.kind() === 'semi') {
        this.pos++;
        continue;
      }
      // unexpected token, stop to avoid an infinite loop
      break;
    }
    // a row break after the last row starts no new one
    if (row.length) {
      endCell();
      rows.push(row);
    }
    const endTok = this.kind() === 'end' ? this.cur : null;
    if (endTok) this.pos++;
    const span = { from: t.from, to: endTok ? endTok.to : t.to };
    if (rows.some((r) => r.length !== rows[0].length)) {
      return { k: 'raw', text: 'the rows of this matrix have different lengths', span };
    }
    const block: Node = { k: 'block', rows, span };
    if (blank) block.note = 'an empty cell of a matrix is read as zero';
    // the bars of a vmatrix are a determinant, and of a Vmatrix a norm
    if (env === 'vmatrix') return { k: 'op', op: 'det', args: [block], span };
    if (env === 'Vmatrix') return { k: 'raw', text: 'the Vmatrix environment is not read', span };
    return block;
  }

  /** Does the current token begin a relation or a condition? */
  private startsRelation(): boolean {
    const t = this.cur;
    if (t.type === 'op' && ['=', '<', '>', '!', ':'].includes(t.value)) return true;
    return t.type === 'cmd' && RELATION_COMMANDS[t.value] !== undefined;
  }

  /** Consumes the rest of a cases cell, up to `&`, `\\\\` or the end. */
  private skipCell(): Node {
    const first = this.cur;
    let depth = 0;
    let last = first;
    while (this.pos < this.tokens.length) {
      const t = this.cur;
      if (depth === 0 && (t.type === 'amp' || t.type === 'nl' || t.type === 'end' || t.type === 'eof')) break;
      if (t.type === 'lparen' || t.type === 'lbrack' || t.type === 'lbrace') depth++;
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        if (depth > 0) depth--;
      }
      last = t;
      this.pos++;
    }
    return { k: 'raw', text: 'a relation inside a group', span: { from: first.from, to: last.to } };
  }

  /**
   * A norm: \|x\| and \|A\|_F.
   *
   * A squared norm is a sum of squares, so it is exact. The unsquared ones
   * are not rational, so they are left unsupported rather than approximated.
   *
   * The matching bar is found before the inside is parsed. Otherwise the
   * product rule sees the closing bar and starts another norm, and a norm on
   * the right of a product, as in `2\|x\|`, is never read.
   */
  private parseNorm(): Node {
    const open = this.cur;
    this.pos++;
    const closeIndex = this.barClose('\\|');
    if (closeIndex < 0) {
      this.pos = this.tokens.length;
      return { k: 'raw', text: 'an unbalanced norm', span: { from: open.from, to: open.to } };
    }
    const inner = this.parseInside(open, closeIndex);
    const close = this.tokens[closeIndex];
    this.pos = closeIndex + 1;
    let kind = '';
    let spanEnd = close.to;
    if (this.kind() === 'sub') {
      this.pos++;
      const sub = this.readSubscript();
      kind = sub.text.replace(/^\\/, '');
      spanEnd = sub.span.to;
    }
    const span = { from: open.from, to: spanEnd };
    const frobenius = kind === 'F' || kind === 'f';
    // the one norm and the infinity norm of a vector, over the reals
    if (kind === '1') return { k: 'call', fn: 'norm1', args: [inner], span };
    if (kind === 'infty') return { k: 'call', fn: 'normInf', args: [inner], span };
    // any other index, \|x\|_p or \|x\|_\Sigma, is a different norm: reading
    // it as the Euclidean one certified \|x\|_\Sigma^2 = x^\top x
    if (kind !== '' && kind !== '2' && !frobenius) return { k: 'raw', text: `the norm \\|.\\|_${kind} is not read`, span };
    // An even power is a polynomial, so it is exact: \|x\|^4 is (x'x)^2. Any
    // other superscript is left where it is and applies to the norm. It used
    // to be dropped, and \|x\|^3 = \|x\| held.
    const sup = this.kind() === 'sup' ? this.tokens[this.pos + 1] : undefined;
    const from = this.pos;
    if (sup) {
      this.pos++;
      const { text, span: supSpan } = this.readSuperscript();
      if (/^\d+$/.test(text) && Number(text) > 0 && Number(text) % 2 === 0) {
        const whole = { from: open.from, to: supSpan.to };
        const square: Node = { k: 'op', op: frobenius ? 'frob' : 'norm2', args: [inner], span: whole };
        return text === '2' ? square : makePower(square, rat(Number(text) / 2), supSpan, whole);
      }
      this.pos = from;
    }
    return { k: 'op', op: frobenius ? 'normF' : 'norm', args: [inner], span };
  }

  private parseBars(): Node {
    const open = this.cur;
    this.pos++;
    const closeIndex = this.barClose('|');
    if (closeIndex < 0) {
      this.pos = this.tokens.length;
      return { k: 'raw', text: 'unbalanced |', span: { from: open.from, to: open.to } };
    }
    const inner = this.parseInside(open, closeIndex);
    const close = this.tokens[closeIndex];
    this.pos = closeIndex + 1;
    return { k: 'op', op: 'abs', args: [inner], span: { from: open.from, to: close.to } };
  }

  /** The next bar of the same kind at the top level, or -1. */
  private barClose(kind: string): number {
    let depth = 0;
    for (let i = this.pos; i < this.tokens.length; i++) {
      const t = this.tokens[i];
      if (t.type === 'lparen' || t.type === 'lbrack' || t.type === 'lbrace') depth++;
      else if (t.type === 'rparen' || t.type === 'rbrack' || t.type === 'rbrace') {
        if (depth > 0) depth--;
      } else if (depth === 0 && t.type === 'csym' && t.value === kind) {
        return i;
      }
    }
    return -1;
  }

  /** Parses the tokens between an opening delimiter and its match. */
  private parseInside(open: Token, closeIndex: number): Node {
    const inner = this.tokens.slice(this.pos, closeIndex);
    const parser = new Parser(inner, '', this.opts);
    try {
      return parser.parseExpression();
    } catch {
      // The inside is not something the engine can read. The row still has
      // a name for the whole construct, so it is left unchecked rather than
      // reported as a parse error.
      const last = inner.at(-1) ?? open;
      return { k: 'raw', text: 'an unreadable group', span: { from: open.to, to: last.to } };
    }
  }
}

function describeToken(t: Token): string {
  switch (t.type) {
    case 'eof':
      return 'end of input';
    case 'ident':
      return `identifier ${t.value}`;
    case 'num':
      return `number ${t.value}`;
    case 'cmd':
      return `command \\${t.value}`;
    case 'op':
      return `operator ${t.value}`;
    default:
      return t.type;
  }
}

type SupKind =
  | { kind: 'transpose' }
  | { kind: 'dagger' }
  | { kind: 'inverse' }
  | { kind: 'inverseT' }
  | { kind: 'sqrtm' }
  | { kind: 'invSqrtm' }
  | { kind: 'power'; powerText: string }
  | { kind: 'label' };

/**
 * A power node. A negative whole power is the inverse of the positive one,
 * so x^{-2} stays exact; a fractional power stays a power with a rational
 * exponent, which the planner sends to numeric mode.
 */
function makePower(base: Node, value: { n: number; d: number }, expSpan: Span, span: Span): Node {
  if (value.d === 1 && value.n < 0) {
    const positive: Node =
      value.n === -1 ? base : { k: 'op', op: 'pow', args: [base, { k: 'num', value: rat(-value.n), span: expSpan }], span };
    return { k: 'op', op: 'inv', args: [positive], span };
  }
  return { k: 'op', op: 'pow', args: [base, { k: 'num', value: rat(value.n, value.d), span: expSpan }], span };
}

/** The value of an exponent: a whole number, or a fraction p/q with a sign. */
function powerValue(text: string): { n: number; d: number } {
  const m = /^(-?)(\d+)\/(\d+)$/.exec(text);
  if (!m) return ratFromDecimal(text);
  const sign = m[1] ? -1 : 1;
  return rat(sign * Number(m[2]), Number(m[3]));
}

export function classifySuperscript(text: string): SupKind {
  const s = text.replace(/\s+/g, '');
  if (s === '\\top' || s === 'T' || s === '\\mathsf{T}' || s === '\\intercal' || s === '^\\top') {
    return { kind: 'transpose' };
  }
  if (s === '-1') return { kind: 'inverse' };
  if (s === '\\dagger' || s === '†' || s === 'H' || s === '\\mathsf{H}') return { kind: 'dagger' };
  if (s === '-\\top' || s === '-T' || s === '-\\mathsf{T}') return { kind: 'inverseT' };
  // a half power is a square root, written as 1/2, \frac{1}{2} or \frac12
  // (review 4.2). The negative half power is the inverse of the square root.
  if (s === '1/2' || s === '\\frac{1}{2}' || s === '\\frac12') return { kind: 'sqrtm' };
  if (s === '-1/2' || s === '-\\frac{1}{2}' || s === '-\\frac12') return { kind: 'invSqrtm' };
  if (/^\d+$/.test(s)) return { kind: 'power', powerText: s };
  // a negative whole power is the inverse of the power: x^{-2}
  if (/^-\d+$/.test(s)) return { kind: 'power', powerText: `${s}/1` };
  // any other rational exponent, 1/3 or -2/3 or \frac{3}{2}, is a power too.
  // It used to fall through to a label, so x^{1/3} became a new symbol with
  // that name and x^{1/3} x^{2/3} = x came back wrong
  const frac = /^(-?)(?:(\d+)\/(\d+)|\\[dt]?frac\{(\d+)\}\{(\d+)\}|\\[dt]?frac(\d)(\d))$/.exec(s);
  if (frac) {
    const n = frac[2] ?? frac[4] ?? frac[6];
    const d = frac[3] ?? frac[5] ?? frac[7];
    if (Number(d) !== 0) return { kind: 'power', powerText: `${frac[1]}${n}/${d}` };
  }
  return { kind: 'label' };
}

// ------------------------------------------------------------------- rows

/**
 * Is there a relation inside a cases or array block?
 *
 * A standalone cases block is a piecewise definition, not prose. It has no
 * top-level relation, so it cannot be parsed as a claim, but it still belongs
 * in the denominator of the coverage measurement. A relation inside an
 * ordinary brace, such as the condition of a set, does not make the row a
 * claim: the review classes that row as prose and keeps it out.
 */
function hasRelationInEnv(tokens: Token[]): boolean {
  let inEnv = 0;
  for (const t of tokens) {
    if (t.type === 'begin') {
      inEnv++;
      continue;
    }
    if (t.type === 'end') {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv === 0) continue;
    if (t.type === 'op' && ['=', '<', '>'].includes(t.value)) return true;
    if (t.type === 'cmd' && RELATION_COMMANDS[t.value] !== undefined) return true;
  }
  return false;
}

/** Finds the relation tokens of a row, at brace depth zero. */
export function findRelations(
  tokens: Token[],
): Array<{ index: number; relation: Relation; text: string; length: number }> {
  const out: Array<{ index: number; relation: Relation; text: string; length: number }> = [];
  let depth = 0;
  let inEnv = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'begin') {
      inEnv++;
      continue;
    }
    if (t.type === 'end') {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv > 0) continue;
    // The argument of \text is prose. A relation inside it, such as the
    // "and" between two claims, is not a relation of the row.
    if (t.type === 'cmd' && t.value === 'text') {
      let braces = 0;
      let j = i;
      for (; j < tokens.length; j++) {
        if (tokens[j].type === 'lbrace') braces++;
        else if (tokens[j].type === 'rbrace') {
          braces--;
          if (braces === 0) break;
        }
      }
      i = j;
      continue;
    }
    if (t.type === 'lbrace' || t.type === 'lparen' || t.type === 'lbrack') {
      depth++;
      continue;
    }
    if (t.type === 'rbrace' || t.type === 'rparen' || t.type === 'rbrack') {
      depth--;
      continue;
    }
    if (depth > 0) continue;

    if (t.type === 'op' && t.value === '=') {
      out.push({ index: i, relation: '=', text: '=', length: 1 });
      continue;
    }
    if (t.type === 'op' && t.value === ':' && tokens[i + 1]?.type === 'op' && tokens[i + 1]?.value === '=') {
      out.push({ index: i, relation: ':=', text: ':=', length: 2 });
      i++;
      continue;
    }
    if (t.type === 'op' && t.value === '<') {
      out.push({ index: i, relation: 'lt', text: '<', length: 1 });
      continue;
    }
    if (t.type === 'op' && t.value === '>') {
      out.push({ index: i, relation: 'gt', text: '>', length: 1 });
      continue;
    }
    if (t.type === 'cmd') {
      const rel = RELATION_COMMANDS[t.value];
      if (rel) out.push({ index: i, relation: rel, text: `\\${t.value}`, length: 1 });
    }
  }
  return out;
}

/**
 * The clauses of one row, split at a top-level comma, semicolon or period
 * that has a claim on both sides.
 *
 * A row such as `A = B, C = D` is two claims, and a comma is not an error.
 * A trailing comma, or a comma before a clause of prose, is not a split: the
 * row keeps its original shape, so the parser still says what it could not
 * read instead of dropping it.
 */
function clauseSplits(tokens: Token[]): Array<{ start: number; end: number }> {
  const separators: number[] = [];
  let depth = 0;
  let inEnv = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'begin') {
      inEnv++;
      continue;
    }
    if (t.type === 'end') {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv > 0) continue;
    if (t.type === 'lbrace' || t.type === 'lparen' || t.type === 'lbrack') {
      depth++;
      continue;
    }
    if (t.type === 'rbrace' || t.type === 'rparen' || t.type === 'rbrack') {
      if (depth > 0) depth--;
      continue;
    }
    if (depth > 0) continue;
    if (t.type === 'comma' || t.type === 'semi' || (t.type === 'op' && t.value === '.')) {
      separators.push(i);
    }
  }
  if (!separators.length) return [];

  const bounds = [-1, ...separators, tokens.length];
  const claims = bounds.slice(0, -1).map((b, k) => findRelations(tokens.slice(b + 1, bounds[k + 1])).length > 0);
  const splits: number[] = [];
  for (let k = 0; k < separators.length; k++) {
    if (claims[k] && claims[k + 1]) splits.push(separators[k]);
  }
  if (!splits.length) return [];

  const clauses: Array<{ start: number; end: number }> = [];
  let from = 0;
  for (const split of splits) {
    clauses.push({ start: from, end: split });
    from = split + 1;
  }
  clauses.push({ start: from, end: tokens.length });
  return clauses;
}

/**
 * Parses one row of text into its parts.
 *
 * A row can hold a single relation, a chain (a = b = c), an implication
 * (A = B => C = D) or two claims separated by a comma. Each of those becomes
 * one or more RowParts.
 */
/** The symbols a row writes with no script on them. */
function bareSymbols(tokens: Token[]): Set<string> {
  const out = new Set<string>();
  tokens.forEach((t, i) => {
    const scripted = tokens[i + 1]?.type === 'sup' || tokens[i + 1]?.type === 'sub';
    if (t.type === 'cmd' && !scripted) out.add(`\\${t.value}`);
    // in a run of letters the script belongs to the last one
    if (t.type === 'ident') for (const letter of scripted ? t.value.slice(0, -1) : t.value) out.add(letter);
  });
  return out;
}

/** Is there anything in this expression the parser left unread? */
function hasRaw(node: Node): boolean {
  return node.k === 'raw' || childrenOf(node).some(hasRaw);
}

export function parseRow(
  _src: string,
  rowText: string,
  offset: number,
  index: number,
  knownFns?: Set<string>,
  macros?: Map<string, Macro>,
  knownValues?: Set<string>,
): ParsedRow {
  const opts: ParseOptions = { knownFns, macros, knownValues };
  // a macro definition that sits in the middle of the mathematics is not
  // mathematics; it is blanked, and the offsets stay where they were
  let tokens = tokenize(blankMacroDefinitions(rowText));
  tokens = expandMacroUses(tokens, macros, rowText);
  // A display row often ends in the punctuation of the sentence around it:
  // "... = 0," or "... = 1;". It is not part of the claim. The tokenizer
  // ends its list with an eof, so the punctuation is just before it.
  for (;;) {
    const at = tokens.length - 2;
    const last = tokens[at];
    if (!last) break;
    if (last.type === 'comma' || last.type === 'semi' || (last.type === 'op' && last.value === '.')) {
      tokens = [...tokens.slice(0, at), tokens[tokens.length - 1]];
      continue;
    }
    break;
  }
  const annotation = extractAnnotation(tokens);
  tokens = stripAnnotation(tokens);
  tokens = blankAlignmentMarkers(tokens);
  opts.bare = bareSymbols(tokens);
  const rels = findRelations(tokens);

  if (rels.length === 0) {
    // A relation inside a cases or array block is a condition of a piecewise
    // definition. It is a claim even when the row has no top-level relation.
    if (hasRelationInEnv(tokens)) {
      return {
        index,
        span: { from: offset, to: offset + rowText.length },
        parts: [],
        annotation,
        error: new ParseFailure('a relation inside an environment', {
          from: offset,
          to: offset + rowText.length,
        }),
      };
    }
    return {
      index,
      span: { from: offset, to: offset + rowText.length },
      parts: [],
      annotation,
      prose: true,
    };
  }

  // Two claims in one row, separated by a comma: read each one, and keep the
  // parts together. If either clause cannot be read, the whole row is
  // unchecked, so a half-read row is never checked.
  const clauses = clauseSplits(tokens);
  if (clauses.length > 1) {
    const merged: RowPart[] = [];
    for (const clause of clauses) {
      const first = tokens[clause.start];
      const last = tokens[clause.end - 1];
      if (!first || !last) continue;
      const parsed = parseRow(_src, rowText.slice(first.from, last.to), offset + first.from, index, knownFns, macros, knownValues);
      if (parsed.prose) continue;
      if (parsed.error) {
        return {
          index,
          span: { from: offset, to: offset + rowText.length },
          parts: [],
          annotation,
          error: parsed.error,
        };
      }
      merged.push(...parsed.parts);
    }
    if (merged.length) {
      return { index, span: { from: offset, to: offset + rowText.length }, parts: merged, annotation };
    }
  }

  const parts: RowPart[] = [];
  const impIndex = rels.findIndex((r) => r.relation === '=>' || r.relation === '<=>');

  // A row that cannot be read is reported, and never checked.
  const failure = (error: unknown): ParsedRow => ({
    index,
    span: { from: offset, to: offset + rowText.length },
    parts: [],
    annotation,
    error:
      error instanceof ParseFailure
        ? { message: error.message, span: { from: offset + error.span.from, to: offset + error.span.to } }
        : { message: String((error as Error)?.message ?? error), span: { from: offset, to: offset + rowText.length } },
  });

  if (impIndex >= 0) {
    const imp = rels[impIndex];
    const premiseTokens = tokens.slice(0, imp.index);
    const conclusionTokens = tokens.slice(imp.index + imp.length);
    let premise: Assertion | null;
    let conclusion: Assertion | null;
    try {
      premise = splitAssertion(premiseTokens, opts);
      conclusion = splitAssertion(conclusionTokens, opts);
    } catch (error) {
      return failure(error);
    }
    const part: RowPart = {
      relation: imp.relation,
      relText: imp.text,
      span: { from: offset, to: offset + rowText.length },
      premise: premise ?? undefined,
      conclusion: conclusion ?? undefined,
    };
    parts.push(part);
    return { index, span: { from: offset, to: offset + rowText.length }, parts, annotation };
  }

  // a chain: the segments between the relations
  const bounds: number[] = [];
  let start = 0;
  for (const r of rels) {
    bounds.push(start, r.index);
    start = r.index + r.length;
  }
  bounds.push(start, tokens.length);

  for (let i = 0; i < rels.length; i++) {
    const rel = rels[i];
    const lhsSeg = i === 0 ? tokens.slice(bounds[0], bounds[1]) : [];
    let rhsSeg = tokens.slice(bounds[2 * i + 2], bounds[2 * i + 3]);
    let proportionalTo: string | undefined;

    // \propto_x says which variable the proportionality is taken in
    if (rel.relation === 'propto' && rhsSeg[0]?.type === 'sub') {
      const parser = new Parser(rhsSeg, '', opts);
      const read = parser.readProportionalityVariable();
      proportionalTo = read.name;
      rhsSeg = rhsSeg.slice(read.tokens);
    }

    let lhs: Node | undefined;
    let rhs: Node | undefined;
    try {
      lhs = (lhsSeg.length ? parseNode(lhsSeg, opts) : null) ?? undefined;
      rhs = (rhsSeg.length ? parseNode(rhsSeg, opts) : null) ?? undefined;
    } catch (error) {
      return failure(error);
    }
    parts.push({
      lhs,
      relation: rel.relation,
      relText: rel.text,
      rhs,
      span: { from: offset, to: offset + rowText.length },
      lhsSpan: lhs?.span,
      rhsSpan: rhs?.span,
      proportionalTo,
    });
  }

  return { index, span: { from: offset, to: offset + rowText.length }, parts, annotation };
}

/** Splits a token slice at its first relation into an assertion. */
function splitAssertion(tokens: Token[], opts: ParseOptions = {}): Assertion | null {
  const rels = findRelations(tokens);
  if (!rels.length) {
    const node = parseNode(tokens, opts);
    if (!node) return null;
    return { lhs: node, relation: 'other', relText: '', lhsSpan: node.span };
  }
  const r0 = rels[0];
  const lhsSeg = tokens.slice(0, r0.index);
  const rhsSeg = tokens.slice(r0.index + 1);
  const lhs = (lhsSeg.length ? parseNode(lhsSeg, opts) : null) ?? undefined;
  const rhs = (rhsSeg.length ? parseNode(rhsSeg, opts) : null) ?? undefined;
  return {
    lhs,
    relation: r0.relation,
    relText: r0.text,
    rhs,
    lhsSpan: lhs?.span,
    rhsSpan: rhs?.span,
  };
}

/**
 * Parses one side of a row.
 *
 * Anything the parser did not use is an error, and not the end of the side:
 * a row with a stray bracket in it is a row SAMOSA did not read, and it has
 * to say so instead of checking the part in front of the bracket.
 */
function parseNode(tokens: Token[], opts: ParseOptions = {}): Node | null {
  if (!tokens.length) return null;
  const parser = new Parser(tokens, '', opts);
  const node = parser.parseExpression();
  // the tokens that carry nothing are not left over, they are the spaces
  let rest = parser.pos;
  while (rest < tokens.length && !tokens[rest].value) rest++;
  if (rest < tokens.length) {
    const leftover = tokens[rest];
    const closing = leftover.type === 'rparen' || leftover.type === 'rbrace' || leftover.type === 'rbrack';
    const what = closing ? 'unbalanced' : 'unexpected';
    throw new ParseFailure(
      `${what} \`${leftover.value}\` at column ${leftover.from + 1}`,
      { from: leftover.from, to: leftover.to },
    );
  }
  return node;
}

/**
 * Blanks the alignment markers of a row.
 *
 * The `&` of an align block is not part of the mathematics, so it is removed
 * before the row is parsed. The ones inside a group are kept, because a
 * matrix is written with them.
 */
function blankAlignmentMarkers(tokens: Token[]): Token[] {
  let depth = 0;
  return tokens.map((token) => {
    if (token.type === 'lbrace' || token.type === 'lparen' || token.type === 'lbrack') depth++;
    else if (token.type === 'rbrace' || token.type === 'rparen' || token.type === 'rbrack') depth--;
    else if (depth === 0 && token.value === '&') return { ...token, value: '' };
    return token;
  });
}

/** The range of a \\text{...} group that ends the row, if there is one. */
function trailingText(tokens: Token[]): { at: number; close: number } | null {
  const eof = tokens.length - 1;
  for (let i = eof; i >= 0; i--) {
    if (tokens[i].type !== 'cmd' || tokens[i].value !== 'text') continue;
    const next = tokens[i + 1];
    if (!next || next.type !== 'lbrace') continue;
    let depth = 1;
    let j = i + 2;
    while (j < tokens.length && depth > 0) {
      const t = tokens[j];
      if (t.type === 'lbrace') depth++;
      else if (t.type === 'rbrace') {
        depth--;
        if (depth === 0) break;
      }
      j++;
    }
    if (depth !== 0) continue;
    // only a group at the very end is a note about the row, not part of it
    if (j !== eof - 1) continue;
    return { at: i, close: j };
  }
  return null;
}

function extractAnnotation(tokens: Token[]): string | undefined {
  const range = trailingText(tokens);
  return range ? renderTokens(tokens.slice(range.at + 2, range.close)).trim() : undefined;
}

/** Drops a trailing \\text{...} group from the token stream. */
function stripAnnotation(tokens: Token[]): Token[] {
  const range = trailingText(tokens);
  if (!range) return tokens;
  return [...tokens.slice(0, range.at), tokens[tokens.length - 1]];
}
