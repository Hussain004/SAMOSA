import type { Dim, Dist, Prop, SymbolDecl } from './decl.ts';
import type { Node, Span } from './ir.ts';
import { canonicalizeSymbol, GREEK, toDisplay } from './notation.ts';
import { indexedName } from './indices.ts';

/**
 * Types, shapes and degree bounds.
 *
 * A derivation says "A is n by m" in prose, in a declaration, or not at all.
 * This module works out what every symbol is, unifies the dimensions with a
 * union find, and reports the shape mistakes in words.
 *
 * The degree bound is computed in the same pass: it is the degree of the
 * polynomial that the step asserts, in the independent sampled parameters.
 * That number is what turns a checkmark into a probability.
 */

export type { Dim, Dist, Prop };

export type Ty =
  | { t: 'scalar' }
  | { t: 'mat'; r: Dim; c: Dim }
  | { t: 'poly' }
  | { t: 'fn'; dom: Ty[]; cod: Ty }
  | { t: 'rv'; of: Ty; dist: Dist };

export interface ShapeError {
  message: string;
  span: Span;
  /**
   * What kind of unreadable this is. A shape error is ⊘: the sizes of the
   * two sides do not fit. An unknown function is not a shape claim at all:
   * SAMOSA just cannot read the name, so it is ? (review 4.4).
   */
  kind?: 'shape' | 'unknown-function';
}

export interface SymbolInfo {
  name: string;
  display: string;
  ty: Ty;
  props: Prop[];
  source: 'declared' | 'preset' | 'inferred';
  /** true when SAMOSA had to guess */
  guessed: boolean;
  /** the assumption that was made, for the guarantee card */
  assumption?: string;
}

export interface Chip {
  id: string;
  message: string;
  span: Span;
  /** the symbol the chip is about */
  symbol?: string;
  /** the choices the user can pick from */
  options?: Array<{ label: string; value: string }>;
}

/** A degree bound: the numerator and the denominator degree of a rational function. */
export interface Deg {
  n: number;
  d: number;
}

export const ZERO_DEG: Deg = { n: 0, d: 0 };
export const LEAF_DEG: Deg = { n: 1, d: 0 };

/** The names a built size such as `(1+n)*m` is made from. */
export function sizeNames(size: string): string[] {
  return size.match(/[^+*()]+/g)?.filter((part) => !/^\d+$/.test(part)) ?? [];
}

/** Union find over the dimension variables. */
export class Dims {
  private parent = new Map<string, string>();
  private rank = new Map<string, number>();

  find(v: string): string {
    const p = this.parent.get(v);
    if (p === undefined) {
      this.parent.set(v, v);
      return v;
    }
    if (p !== v) {
      const root = this.find(p);
      this.parent.set(v, root);
      return root;
    }
    return v;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    // a size built from others, like n+m, stays the root over a size the
    // engine invented, so its value can be read off it. Not when it is built
    // from that very size: k = k+n has no value to read
    for (const [built, fresh] of [[ra, rb], [rb, ra]]) {
      if (/[+*]/.test(built) && /^#\d/.test(fresh) && !this.mentions(built, fresh)) {
        this.parent.set(fresh, built);
        return;
      }
    }
    const rankA = this.rank.get(ra) ?? 0;
    const rankB = this.rank.get(rb) ?? 0;
    if (rankA < rankB) this.parent.set(ra, rb);
    else if (rankA > rankB) this.parent.set(rb, ra);
    else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
    }
  }

  /** Is this built size made from that root, directly or through another? */
  private mentions(built: string, root: string): boolean {
    return sizeNames(built).some((name) => {
      const r = this.find(name);
      return r === root || r === built || (/[+*]/.test(r) && this.mentions(r, root));
    });
  }

  /** The dimension variables in a stable order. */
  all(): string[] {
    const roots = new Set<string>();
    for (const key of this.parent.keys()) roots.add(this.find(key));
    return [...roots].sort();
  }
}

export interface TypeContext {
  decls: Map<string, SymbolDecl>;
  /** the definitions that have been established so far */
  defs: Map<string, Node>;
  /** the symbols whose type is being inferred, to stop a cycle */
  inferring: Set<string>;
  dims: Dims;
  symbols: Map<string, SymbolInfo>;
  chips: Chip[];
  errors: ShapeError[];
  /** the declared dimensions that clashed, so the card can show a size that does not fit */
  shapeConflicts: Array<{ what: string; a: string; b: string }>;
  /** the dimension variables that the step uses */
  dimVars: string[];
  /** fresh dimension names, for the undeclared symbols */
  freshCount: number;
  /** the index variables bound by the enclosing sums */
  bound: Set<string>;
  /** every index a sum of the derivation binds */
  indices: Set<string>;
  /** the names used as the end of a sum or as a whole exponent: they are sizes */
  whole: Set<string>;
  /** the range of the bound indices, while a degree is read */
  ranges: Map<string, [number, number]>;
  /** the layout convention for gradients */
  layout: 'denominator' | 'numerator';
  /** dimension variables a declaration pins to one value, such as `n = 3` */
  pinned: Record<string, number>;
  /** the sizes the cross product fixed its vectors to, read by the sweep */
  fixed: Set<number>;
}

export function createContext(
  decls: SymbolDecl[],
  layout: 'denominator' | 'numerator' = 'denominator',
  pinned: Record<string, number> = {},
): TypeContext {
  const map = new Map<string, SymbolDecl>();
  for (const d of decls) map.set(d.name, d);
  // a random variable takes the shape of its mean
  for (const d of decls) {
    if (d.kind !== 'random' || d.rows) continue;
    const dist = d.dist;
    if (!dist) continue;
    const meanName = dist.kind === 'normal' ? dist.mu : dist.kind === 'uniform' ? dist.a : null;
    if (!meanName) continue;
    const mean = map.get(canonicalizeSymbol(meanName));
    if (mean && mean.rows) {
      d.rows = mean.rows;
      d.cols = mean.cols;
    }
  }
  const dimVars: string[] = [];
  for (const d of decls) {
    for (const dim of [d.rows, d.cols, d.cod, ...(d.dom ?? [])]) {
      if (dim && typeof dim !== 'number' && !dimVars.includes(dim.v)) dimVars.push(dim.v);
    }
  }
  return {
    decls: map,
    defs: new Map(),
    inferring: new Set(),
    dims: new Dims(),
    symbols: new Map(),
    chips: [],
    errors: [],
    shapeConflicts: [],
    dimVars,
    freshCount: 0,
    bound: new Set(),
    indices: new Set(),
    whole: new Set(),
    ranges: new Map(),
    layout,
    pinned,
    fixed: new Set(),
  };
}

/**
 * The size a type rule fixed a dimension to, if any. A cross product makes
 * its vectors size 3, and a sweep that still tried n = 2 would make a true
 * row a shape error.
 */
export function fixedSize(ctx: TypeContext, root: string): number | undefined {
  for (const k of ctx.fixed) if (ctx.dims.find(`#fixed${k}`) === root) return k;
  return undefined;
}

function freshDim(ctx: TypeContext): Dim {
  ctx.freshCount += 1;
  const v = `#${ctx.freshCount}`;
  ctx.dims.union(v, v);
  return { v };
}

function dimName(d: Dim): string {
  return typeof d === 'number' ? String(d) : d.v;
}

export function sameDim(a: Dim, b: Dim): boolean {
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  return false;
}

/**
 * Unifies two dimensions, reporting a mismatch when they cannot agree.
 *
 * Two different dimension variables never merge: `n` and `m` are different
 * sizes, and a step that needs them to be equal has a shape error. That is
 * what catches the transposes that only work when everything is square.
 */
export function unifyDim(ctx: TypeContext, a: Dim, b: Dim, what: string, span: Span): Dim | null {
  if (typeof a === 'number' && typeof b === 'number') {
    if (a !== b) {
      ctx.errors.push({ message: `${what}: the sizes ${a} and ${b} do not match`, span });
      return null;
    }
    return a;
  }
  if (typeof a === 'number') {
    ctx.dims.union((b as { v: string }).v, `#fixed${a}`);
    return a;
  }
  if (typeof b === 'number') {
    ctx.dims.union((a as { v: string }).v, `#fixed${b}`);
    return b;
  }
  const av = (a as { v: string }).v;
  const bv = (b as { v: string }).v;
  if (av !== bv && !isFreshDim(av) && !isFreshDim(bv)) {
    ctx.errors.push({
      message: `${what}: the sizes ${av} and ${bv} do not match`,
      span,
    });
    // the card of the shape verdict shows the sizes that do not fit, not an
    // example that accidentally agrees
    ctx.shapeConflicts.push({ what, a: av, b: bv });
  }
  ctx.dims.union(av, bv);
  return a;
}

/** A dimension variable that SAMOSA invented, which may merge with anything. */
function isFreshDim(v: string): boolean {
  return v.startsWith('#');
}

function isMatrix(t: Ty): t is { t: 'mat'; r: Dim; c: Dim } {
  return t.t === 'mat';
}

function isScalar(t: Ty): boolean {
  return t.t === 'scalar';
}

/** The shape of a type as text, for the messages. */
export function shapeText(t: Ty, ctx: TypeContext): string {
  if (t.t === 'scalar') return 'a scalar';
  if (t.t === 'poly') return 'a shape that is still open';
  if (t.t === 'fn') return 'a function';
  if (t.t === 'rv') return shapeText(t.of, ctx);
  return `${dimText(t.r, ctx)} by ${dimText(t.c, ctx)}`;
}

function dimText(d: Dim, ctx: TypeContext): string {
  if (typeof d === 'number') return String(d);
  const root = ctx.dims.find(d.v);
  const named = ctx.dimVars.includes(root) ? root : '?';
  return named;
}

/** The name of a dimension variable, if it has one we can show. */
export function dimLabel(ctx: TypeContext, d: Dim): string {
  if (typeof d === 'number') return String(d);
  return ctx.dims.find(d.v);
}

/** A chip for a reading the parser had to choose; a node is typed many times, and says it once. */
function addNote(ctx: TypeContext, message: string, span: Span): void {
  if (ctx.chips.some((c) => c.id === 'reading' && c.message === message)) return;
  ctx.chips.push({ id: 'reading', message, span });
}

const CONSTANTS = new Set(['e', 'pi', '\\pi', 'i', 'j']);

/**
 * Infers the type of an expression.
 *
 * The rules are the ones of F3: declared symbols win, then the presets, then
 * the heuristics. Every heuristic leaves a chip behind.
 */
export function inferType(ctx: TypeContext, node: Node): Ty {
  if (node.note) addNote(ctx, node.note, node.span);
  switch (node.k) {
    case 'num':
      return { t: 'scalar' };
    case 'sym':
      return symbolType(ctx, node.name, node.span);
    case 'op':
      return opType(ctx, node);
    case 'call':
      return callType(ctx, node.fn, node.args, node.span);
    case 'deriv':
      return derivType(ctx, node);
    case 'expect':
      return expectType(ctx, node);
    case 'bigop': {
      const saved = new Set(ctx.bound);
      ctx.bound.add(node.idx);
      ctx.indices.add(node.idx);
      const t = inferType(ctx, node.body);
      ctx.bound = saved;
      // a sum without an explicit range takes it from the shape of a
      // component of its body: z_j with z: n is a sum over 1..n, and the
      // row says so with a chip
      if (node.lo === null && node.hi === null) {
        const hint = inferIndexBound(ctx, node.body, node.idx, node.span);
        if (hint) {
          node.lo = { k: 'num', value: { n: 1, d: 1 }, span: node.span };
          node.hi = hint.hi;
          ctx.chips.push({
            id: 'index-bound',
            span: node.span,
            message: hint.message,
          });
        }
      }
      // the bounds are worth typing too: the size symbol they carry is
      // registered, and the dimension vars can be collected from it
      for (const end of [node.lo, node.hi]) {
        if (!end) continue;
        inferType(ctx, end);
        markWhole(ctx, end, true);
      }
      return t;
    }
    case 'block': {
      // the shape of a block is the sum of the cell shapes, not the count of
      // the block rows and columns (review 4.3): a scalar cell is 1 by 1,
      // and the cells of one block row agree in rows, one block column in
      // columns
      const types = new Map<Node, Ty>();
      for (const row of node.rows) for (const cell of row) types.set(cell, inferType(ctx, cell));
      const rowsOf = (t: Ty): Dim => (t.t === 'mat' ? t.r : 1);
      const colsOf = (t: Ty): Dim => (t.t === 'mat' ? t.c : 1);
      const heights: Dim[] = [];
      for (const row of node.rows) {
        let h: Dim | null = null;
        for (const cell of row) {
          const t = types.get(cell);
          if (!t || isZeroCell(cell)) continue;
          h = h === null ? rowsOf(t) : (unifyDim(ctx, h, rowsOf(t), 'a block row', node.span) ?? h);
        }
        heights.push(h ?? 1);
      }
      const widths: Dim[] = [];
      for (let j = 0; j < (node.rows[0]?.length ?? 0); j++) {
        let w: Dim | null = null;
        for (const row of node.rows) {
          const t = types.get(row[j]);
          if (!t || isZeroCell(row[j])) continue;
          w = w === null ? colsOf(t) : (unifyDim(ctx, w, colsOf(t), 'a block column', node.span) ?? w);
        }
        widths.push(w ?? 1);
      }
      let r: Dim | null = null;
      for (const h of heights) r = r === null ? h : addDim(r, h);
      let c: Dim | null = null;
      for (const w of widths) c = c === null ? w : addDim(c, w);
      return { t: 'mat', r: r ?? 0, c: c ?? 0 };
    }
    case 'piecewise': {
      // the shape is the unification of the value branches
      let ty: Ty = { t: 'poly' };
      for (const { value } of node.cases) {
        const t = inferType(ctx, value);
        if (t.t === 'mat' && ty.t === 'poly') ty = t;
        else if (t.t === 'mat' && ty.t === 'mat') {
          unifyDim(ctx, ty.r, t.r, 'the branches of a piecewise', node.span);
          unifyDim(ctx, ty.c, t.c, 'the branches of a piecewise', node.span);
        } else if (t.t === 'scalar' && ty.t === 'poly') ty = t;
      }
      return ty;
    }
    case 'cond': {
      inferType(ctx, node.lhs);
      inferType(ctx, node.rhs);
      return { t: 'scalar' };
    }
    case 'raw':
      return { t: 'poly' };
  }
}

/** Is this name a size, so that its value is the size of the instance? */
export function isWhole(ctx: TypeContext, name: string): boolean {
  return ctx.whole.has(name) || ctx.dimVars.includes(name);
}

/** Is this expression a whole number whatever is sampled: a size, an index, or arithmetic on them? */
export function isWholeNode(ctx: TypeContext, node: Node): boolean {
  if (node.k === 'num') return node.value.d === 1;
  if (node.k === 'sym') return isWhole(ctx, node.name) || ctx.indices.has(node.name);
  if (node.k !== 'op' || !['add', 'sub', 'neg', 'mul', 'dot', 'div'].includes(node.op)) return false;
  return node.args.every((arg) => isWholeNode(ctx, arg));
}

/** Marks the sizes of a bound or of an exponent. */
function markWhole(ctx: TypeContext, node: Node, declared: boolean): void {
  if (node.k === 'sym') {
    const info = ctx.symbols.get(node.name);
    const size = info?.ty.t === 'scalar' && (declared || info.props.some((p) => p === 'size'));
    if (size && !ctx.bound.has(node.name) && !ctx.defs.has(node.name)) ctx.whole.add(node.name);
  }
  if (node.k === 'op') for (const arg of node.args) markWhole(ctx, arg, declared);
}

/** A zero written in a block matrix is the zero block of whatever size fits. */
export function isZeroCell(cell: Node): boolean {
  return cell.k === 'num' && cell.value.n === 0;
}

/** The type of a symbol, from its declaration or from the heuristics. */
export function symbolType(ctx: TypeContext, name: string, span: Span): Ty {
  const existing = ctx.symbols.get(name);
  if (existing) return existing.ty;

  // a symbol that was defined earlier takes the shape of its definition
  const def = ctx.defs.get(name);
  if (def && !ctx.inferring.has(name)) {
    ctx.inferring.add(name);
    const ty = inferType(ctx, def);
    ctx.inferring.delete(name);
    ctx.symbols.set(name, {
      name,
      display: toDisplay(name),
      ty,
      props: [],
      source: 'declared',
      guessed: false,
      assumption: `${toDisplay(name)} is the symbol that was defined earlier`,
    });
    return ty;
  }

  const decl = ctx.decls.get(name);
  if (decl) {
    const ty = declType(decl, ctx.decls);
    ctx.symbols.set(name, {
      name,
      display: decl.display || toDisplay(name),
      ty,
      props: decl.props,
      source: decl.source,
      guessed: false,
    });
    return ty;
  }

  // a component of a declared vector or matrix: `z_i` with `z: n`, and
  // `A_{ij}` with `A: m×n`. The component is the parent's entry, so it is a
  // scalar with no sampling of its own.
  const component = componentOf(ctx, name);
  if (component) {
    // the parent is what the component IS: registering it here means the
    // sampler draws it, so components have something to be read from
    symbolType(ctx, indexedName(name)!.base, span);
    ctx.symbols.set(name, {
      name,
      display: toDisplay(name),
      ty: component.ty,
      props: ['component'],
      source: 'inferred',
      guessed: false,
      assumption: component.assumption,
    });
    return component.ty;
  }

  const family = familyDecl(ctx, name);
  if (family) {
    const ty = declType(family, ctx.decls);
    const assumption = `${toDisplay(name)} has the shape declared for ${toDisplay(family.name)}`;
    ctx.symbols.set(name, { name, display: toDisplay(name), ty, props: family.props, source: 'inferred', guessed: false, assumption });
    addNote(ctx, assumption, span);
    return ty;
  }

  // the heuristics of F3
  const base = baseLetter(name);
  const guess = guessType(ctx, name, base);
  ctx.symbols.set(name, {
    name,
    display: toDisplay(name),
    ty: guess.ty,
    props: guess.props,
    source: 'inferred',
    guessed: true,
    assumption: guess.assumption,
  });
  if (guess.chip) ctx.chips.push({ ...guess.chip, span, symbol: name });
  return guess.ty;
}

function declType(decl: SymbolDecl, decls?: Map<string, SymbolDecl>): Ty {
  if (decl.kind === 'scalar') return { t: 'scalar' };
  if (decl.kind === 'function') {
    return { t: 'fn', dom: (decl.dom ?? []).map((d) => ({ t: 'mat', r: d, c: d })), cod: { t: 'scalar' } };
  }
  if (decl.kind === 'random') {
    const of = decl.rows
      ? { t: 'mat' as const, r: decl.rows, c: decl.cols ?? decl.rows }
      : rvShape(decl.dist, decls, decl.name);
    return { t: 'rv', of, dist: decl.dist ?? { kind: 'normal', mu: '0', sigma: '1' } };
  }
  const r = decl.rows ?? freshDimCtx(decl);
  const c = decl.cols ?? r;
  return { t: 'mat', r, c };
}

function freshDimCtx(decl: SymbolDecl): Dim {
  return { v: `#${decl.name}` };
}

/**
 * The shape of a random variable is the shape of its law.
 *
 * x ~ N(mu, Sigma) has the shape of mu, or of the covariance when the mean
 * is written as a literal: a Gaussian on a space is a vector, and the
 * dimension comes from Sigma when it is declared. When nothing pins the
 * dimension down (N(0, I)), a fresh one is returned so the checker can
 * size it at check time. Two literals make it a scalar: N(0, 1) is the
 * one-dimensional case.
 */
function rvShape(
  dist: SymbolDecl['dist'],
  decls: Map<string, SymbolDecl> | undefined,
  name: string,
): Ty {
  const literal = (text: string): boolean => /^-?[0-9]+(\/[0-9]+)?$/.test(text.trim());
  if (dist?.kind === 'normal') {
    const muText = dist.mu.trim();
    const sigmaText = dist.sigma.trim();
    if (literal(muText) && literal(sigmaText)) return { t: 'scalar' };
    const lookup = (text: string): SymbolDecl | undefined =>
      decls?.get(text) ?? decls?.get(canonicalizeSymbol(text));
    const mu = literal(muText) ? undefined : lookup(muText);
    if (mu) {
      if (mu.kind === 'scalar') return { t: 'scalar' };
      if (mu.kind === 'vector') return { t: 'mat', r: mu.rows ?? freshDimCtx(mu), c: 1 };
      if (mu.kind === 'matrix') return { t: 'mat', r: mu.rows ?? freshDimCtx(mu), c: mu.cols ?? 1 };
    }
    const sigma = sigmaText === 'I' ? undefined : lookup(sigmaText);
    if (sigma?.rows) return { t: 'mat', r: sigma.rows, c: 1 };
    // no dimension is pinned down: a fresh one, sized at check time
    return { t: 'mat', r: { v: `#${name}` }, c: 1 };
  }
  return { t: 'scalar' };
}

function baseLetter(name: string): string {
  const stripped = name.replace(/^(\\[A-Za-z]+)+/, '');
  const m = stripped.match(/^([A-Za-z]+)/);
  return m ? m[1] : stripped;
}

/**
 * The range a bare `\\sum_i` intends, from a component of its body.
 *
 * `z_j` with `z: n` is a component of z, and the sum runs over 1..n. The
 * first subscript letter reads the row dimension, the second the column
 * one; a vector has only the first.
 */
function inferIndexBound(
  ctx: TypeContext,
  body: Node,
  idx: string,
  span: Span,
): { hi: Node; message: string } | null {
  let answer: { hi: Node; message: string } | null = null;
  const visit = (node: Node | undefined): void => {
    if (!node || answer) return;
    if (node.k === 'sym') {
      const parts = indexedName(node.name);
      if (!parts) return;
      const { base } = parts;
      const pos = parts.indices.indexOf(idx);
      if (pos < 0) return;
      const decl = ctx.decls.get(base);
      const info = ctx.symbols.get(base);
      const ty = info?.ty ?? (decl ? declType(decl, ctx.decls) : undefined);
      if (ty?.t !== 'mat') return;
      const dim = pos === 0 ? ty.r : ty.c;
      const hi = dimNode(dim, span);
      if (!hi) return;
      const name = hi.k === 'sym' ? hi.name : String(dim);
      answer = { hi, message: `the range of ${idx} is 1..${name}, from the shape of ${name}` };
      return;
    }
    if (node.k === 'bigop') {
      visit(node.body);
      if (node.lo) visit(node.lo);
      if (node.hi) visit(node.hi);
      return;
    }
    if (node.k === 'deriv') {
      visit(node.f);
      for (const w of node.wrt) visit(w);
      return;
    }
    if (node.k === 'expect') {
      for (const arg of node.args) visit(arg);
      return;
    }
    if (node.k === 'block') {
      for (const row of node.rows) for (const cell of row) visit(cell);
      return;
    }
    if ('args' in node && Array.isArray((node as { args?: Node[] }).args)) {
      for (const arg of (node as { args: Node[] }).args) visit(arg);
    }
  };
  visit(body);
  return answer;
}

/** A dimension as a node a bound can read: a number, or the name of a dimension variable. */
function dimNode(d: Dim, span: Span): Node | null {
  if (typeof d === 'number') return { k: 'num', value: { n: d, d: 1 }, span };
  if (d.v.startsWith('#')) return null;
  return { k: 'sym', name: d.v, display: toDisplay(d.v), span };
}

/**
 * The component reading of a symbol: one or two letters of subscript on a
 * letter base, where the base is a declared vector or matrix. A digit is a
 * literal position, a letter is a bound index.
 */
function componentOf(ctx: TypeContext, name: string): { ty: Ty; assumption: string } | null {
  const parts = indexedName(name);
  if (!parts) return null;
  const { base, indices } = parts;
  const decl = ctx.decls.get(base);
  const def = ctx.defs.get(base);
  const ty =
    ctx.symbols.get(base)?.ty ?? (decl ? declType(decl, ctx.decls) : def ? symbolType(ctx, base, def.span) : undefined);
  if (!ty || ty.t !== 'mat') return null;
  const count = ty.c !== 1 && indices.length === 1 && /^\d\d$/.test(indices[0]) ? 2 : indices.length;
  if (count !== (ty.c === 1 ? 1 : 2)) return null;
  return { ty: { t: 'scalar' }, assumption: `${toDisplay(name)} is a component of ${toDisplay(base)}` };
}

/**
 * The declaration of a family: with `x_i: n`, the names x_j, x_{i+1} and x_1
 * are members of it, and they have its shape.
 */
function familyDecl(ctx: TypeContext, name: string): SymbolDecl | null {
  const parts = indexedName(name);
  if (!parts) return null;
  for (const [declared, decl] of ctx.decls) {
    const pattern = indexedName(declared);
    if (!pattern || decl.kind === 'random' || decl.kind === 'function') continue;
    if (pattern.base !== parts.base || pattern.indices.length !== parts.indices.length) continue;
    if (pattern.indices.every((expr) => /^[A-Za-z]$/.test(expr))) return decl;
  }
  return null;
}

interface Guess {
  ty: Ty;
  props: Prop[];
  assumption?: string;
  chip?: Omit<Chip, 'span'>;
}

function guessType(ctx: TypeContext, name: string, base: string): Guess {
  // I, 0 and the ones vector take the shape of whatever they are used with
  if (base === 'I' && !name.includes('_')) {
    // the identity is square, so both sides of it carry the same fresh dim:
    // an identity never meets a product it cannot join, and det of it is a
    // square matrix like any other
    const d = freshDim(ctx);
    return {
      ty: { t: 'mat', r: d, c: d },
      props: ['ident'],
      assumption: 'I is the identity matrix',
    };
  }
  // I_n and I_3 say their size
  const sized = /^I_([a-zA-Z]|\d+)$/.exec(name);
  if (sized && !ctx.bound.has(sized[1])) {
    const d: Dim = /^\d/.test(sized[1]) ? Number(sized[1]) : { v: sized[1] };
    if (typeof d !== 'number') ctx.whole.add(d.v);
    return { ty: { t: 'mat', r: d, c: d }, props: ['ident'], assumption: `${toDisplay(name)} is the identity matrix of size ${sized[1]}` };
  }
  if (base === '0' && !name.includes('_')) {
    return {
      ty: { t: 'mat', r: freshDim(ctx), c: freshDim(ctx) },
      props: ['zero'],
      assumption: '0 is the zero matrix',
    };
  }
  if (name === '\\mathbf{1}' || name === '\\mathbf1' || base === '\\mathbf1') {
    return {
      ty: { t: 'mat', r: freshDim(ctx), c: freshDim(ctx) },
      props: ['ones'],
      assumption: 'the ones vector',
    };
  }
  if (CONSTANTS.has(name) || CONSTANTS.has(base)) {
    if (!name.includes('_')) {
      return { ty: { t: 'scalar' }, props: [], assumption: `${name} is a constant` };
    }
  }
  // the dimension variables
  if (isWhole(ctx, name)) return { ty: { t: 'scalar' }, props: ['size'], assumption: `${name} is a size` };
  if (/^[nmdkNTTP]$/.test(base) && !name.includes('_')) {
    return { ty: { t: 'scalar' }, props: ['size'], assumption: `${name} is a size` };
  }
  // the index variables
  if (ctx.bound.has(name)) {
    return { ty: { t: 'scalar' }, props: [], assumption: `${name} is an index` };
  }

  const isGreek = GREEK.has(base) || /\\[a-zA-Z]+$/.test(name);
  const isCapital = /^[A-Z]/.test(base);

  if (isGreek || isCapital) {
    const props: Prop[] = [];
    if (base === 'Sigma' || base === 'Lambda' || base === '\\Sigma' || base === '\\Lambda') props.push('sym');
    return {
      ty: { t: 'mat', r: freshDim(ctx), c: freshDim(ctx) },
      props,
      assumption: `${name} is a matrix${props.length ? ' (symmetric)' : ''}`,
      chip: {
        id: 'shape-guess',
        message: `${name} is treated as a matrix${props.length ? ' with symmetric structure' : ''}. Declare it to be sure.`,
        options: [
          { label: 'matrix', value: 'matrix' },
          { label: 'vector', value: 'vector' },
          { label: 'scalar', value: 'scalar' },
        ],
      },
    };
  }

  return {
    ty: { t: 'scalar' },
    props: [],
    assumption: `${name} is a scalar`,
    chip: {
      id: 'shape-guess',
      message: `${name} is treated as a scalar. Declare it to be sure.`,
      options: [
        { label: 'scalar', value: 'scalar' },
        { label: 'vector', value: 'vector' },
        { label: 'matrix', value: 'matrix' },
      ],
    },
  };
}

function opType(ctx: TypeContext, node: Extract<Node, { k: 'op' }>): Ty {
  // a random variable behaves like the matrix it is drawn from
  const args = node.args.map((a) => {
    const t = inferType(ctx, a);
    return t.t === 'rv' ? t.of : t;
  });
  switch (node.op) {
    case 'add':
    case 'sub': {
      const a = args[0];
      const b = args[1];
      if (a.t === 'poly' || b.t === 'poly') return { t: 'poly' };
      if (isScalar(a) && isScalar(b)) return { t: 'scalar' };
      if (isScalar(a) && isMatrix(b)) return b;
      if (isMatrix(a) && isScalar(b)) return a;
      if (isMatrix(a) && isMatrix(b)) {
        const rows = unifyDim(ctx, a.r, b.r, 'in a sum', node.span);
        const cols = unifyDim(ctx, a.c, b.c, 'in a sum', node.span);
        return { t: 'mat', r: rows ?? a.r, c: cols ?? a.c };
      }
      ctx.errors.push({ message: 'these two terms do not have the same shape', span: node.span });
      return { t: 'poly' };
    }
    case 'neg': {
      const a = args[0];
      return a;
    }
    case 'cross': {
      // two column vectors: the cross product, which only exists in three
      // dimensions, so both sizes are 3. Anything else is a plain product.
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b) && a.c === 1 && b.c === 1) {
        unifyDim(ctx, a.r, 3, 'in a cross product', node.span);
        unifyDim(ctx, b.r, 3, 'in a cross product', node.span);
        // only this rule fixes a size for the sweep: other unions with a
        // constant (a density, a column of ones) were never read as sizes
        ctx.fixed.add(3);
        return { t: 'mat', r: 3, c: 1 };
      }
      // anything else is the product the times stood for, and the node says
      // so, so the repairs, the shrinker and the NumPy printer see a product
      (node as { op: string }).op = 'mul';
      return productType(ctx, a, b, node.span);
    }
    case 'dot': {
      const a = args[0];
      const b = args[1];
      const vectors = isMatrix(a) && isMatrix(b) && a.c === 1 && b.c === 1 && a.r !== 1 && b.r !== 1;
      (node as { op: string }).op = vectors ? 'inner' : 'mul';
      if (!vectors) return productType(ctx, a, b, node.span);
      unifyDim(ctx, a.r, b.r, 'in an inner product', node.span);
      return { t: 'scalar' };
    }
    case 'mul':
      return productType(ctx, args[0], args[1], node.span);
    case 'div': {
      const a = args[0];
      const b = args[1];
      if (isScalar(a) && isScalar(b)) return { t: 'scalar' };
      if (isMatrix(a) && isScalar(b)) return a;
      if (isMatrix(a) && isMatrix(b)) {
        // a quotient of matrices keeps the shape of the numerator: the inner
        // sizes have to agree, and nothing else is constrained
        unifyDim(ctx, a.c, b.r, 'in a quotient', node.span);
        return { t: 'mat', r: a.r, c: a.c };
      }
      return { t: 'poly' };
    }
    case 'pow': {
      const a = args[0];
      if (node.args[1]) markWhole(ctx, node.args[1], false);
      if (isMatrix(a) && !isWideMatrix(a) && a.r !== a.c) {
        ctx.errors.push({ message: 'a power of a vector is not read', span: node.span, kind: 'unknown-function' });
      }
      return a;
    }
    case 'inv': {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, 'in an inverse', node.span);
        return a;
      }
      return { t: 'scalar' };
    }
    case 'invT': {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, 'in an inverse', node.span);
        return { t: 'mat', r: a.c, c: a.r };
      }
      return { t: 'scalar' };
    }
    case 'T': {
      const a = args[0];
      if (isMatrix(a)) return { t: 'mat', r: a.c, c: a.r };
      return { t: 'scalar' };
    }
    case 'dagger': {
      const a = args[0];
      if (isMatrix(a)) return { t: 'mat', r: a.c, c: a.r };
      return { t: 'scalar' };
    }
    case 'tr':
    case 'det':
    case 'frob':
    case 'normF':
      return { t: 'scalar' };
    case 'norm2':
    case 'norm': {
      // the norm of a matrix without an F is the spectral one, and its square
      // is not the sum of the squares of the entries
      if (isWideMatrix(args[0])) {
        addNote(ctx, 'the norm of a matrix is read as the spectral norm; write \\|A\\|_F for the Frobenius norm', node.span);
        if (node.op === 'norm2') {
          const norm: Node = { k: 'op', op: 'norm', args: node.args, span: node.span };
          const two: Node = { k: 'num', value: { n: 2, d: 1 }, span: node.span };
          Object.assign(node, { op: 'pow', args: [norm, two] });
        }
      }
      return { t: 'scalar' };
    }
    case 'abs': {
      const a = args[0];
      if (isMatrix(a) && isWideMatrix(a)) {
        addNote(ctx, 'the bars around a matrix are read as its determinant', node.span);
        unifyDim(ctx, a.r, a.c, 'in a determinant', node.span);
        (node as { op: string }).op = 'det';
      } else if (isMatrix(a) && !(a.r === 1 && a.c === 1)) {
        ctx.errors.push({ message: 'the bars around a vector are not read; write \\|x\\| for its norm', span: node.span, kind: 'unknown-function' });
      }
      return { t: 'scalar' };
    }
    case 'adj': {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, 'in an adjugate', node.span);
        return a;
      }
      return { t: 'scalar' };
    }
    case 'kron': {
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b)) {
        return { t: 'mat', r: mulDim(a.r, b.r), c: mulDim(a.c, b.c) };
      }
      return { t: 'poly' };
    }
    case 'had': {
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b)) {
        const rows = unifyDim(ctx, a.r, b.r, 'in an element wise product', node.span);
        const cols = unifyDim(ctx, a.c, b.c, 'in an element wise product', node.span);
        return { t: 'mat', r: rows ?? a.r, c: cols ?? a.c };
      }
      return { t: 'poly' };
    }
    case 'inner':
      return { t: 'scalar' };
    case 'vec': {
      const a = args[0];
      if (isMatrix(a)) return { t: 'mat', r: mulDim(a.r, a.c), c: 1 };
      return { t: 'scalar' };
    }
    case 'diag': {
      const a = args[0];
      if (isMatrix(a)) return { t: 'mat', r: a.r, c: a.r };
      return { t: 'scalar' };
    }
    case 'sqrtm': {
      const a = args[0];
      return a;
    }
    case 'conj': {
      const a = args[0];
      return a;
    }
  }
}

/** Is this a matrix with more than one row and more than one column? */
function isWideMatrix(t: Ty): boolean {
  return isMatrix(t) && t.r !== 1 && t.c !== 1;
}

/** Both orders of a sum or a product of sizes are the same size: n+1 is 1+n. */
function builtDim(parts: Dim[], sign: '+' | '*'): Dim {
  const names = parts.map(dimName).map((n) => (sign === '*' && n.includes('+') ? `(${n})` : n));
  return { v: names.sort().join(sign) };
}

function mulDim(a: Dim, b: Dim): Dim {
  if (typeof a === 'number' && typeof b === 'number') return a * b;
  if (a === 1) return b;
  if (b === 1) return a;
  return builtDim([a, b], '*');
}

/** The sum of two dimensions, as a block shape needs. */
function addDim(a: Dim, b: Dim): Dim {
  if (typeof a === 'number' && typeof b === 'number') return a + b;
  return builtDim([a, b], '+');
}

/** The type of a product of two factors. */
function productType(ctx: TypeContext, a: Ty, b: Ty, span: Span): Ty {
  if (a.t === 'poly' || b.t === 'poly') return { t: 'poly' };
  if (isScalar(a) && isScalar(b)) return { t: 'scalar' };
  if (isScalar(a) && isMatrix(b)) return b;
  if (isMatrix(a) && isScalar(b)) return a;
  if (isMatrix(a) && isMatrix(b)) {
    unifyDim(ctx, a.c, b.r, 'in a product', span);
    return { t: 'mat', r: a.r, c: b.c };
  }
  ctx.errors.push({ message: 'these two factors do not have compatible shapes', span });
  return { t: 'poly' };
}

function callType(ctx: TypeContext, fn: string, args: Node[], span: Span): Ty {
  const types = args.map((a) => inferType(ctx, a));
  switch (fn) {
    case 'det':
    case 'tr':
    case 'trace':
    case 'norm':
    case 'logdet':
    case 'norm1':
    case 'normInf':
      return { t: 'scalar' };
    case 'factorial':
    case 'binom':
      for (const arg of args) markWhole(ctx, arg, true);
      return { t: 'scalar' };
    case 'var': {
      // the variance of a vector is its covariance matrix
      const a = types[0];
      if (a && isMatrix(a) && !(a.c === 1 && a.r === 1)) return { t: 'mat', r: a.r, c: a.r };
      return { t: 'scalar' };
    }
    case 'cov': {
      const a = types[0];
      const b = types[1];
      if (a && b && isMatrix(a) && isMatrix(b)) return { t: 'mat', r: a.r, c: b.r };
      return { t: 'scalar' };
    }
    case 'exp':
    case 'log':
    case 'ln':
    case 'sqrt':
    case 'sin':
    case 'cos':
    case 'tan':
    case 'tanh':
    case 'sigmoid':
    case 'relu':
    case 'softmax':
    case 'conj':
      // these act element wise, so they keep the shape of their argument
      return types[0] ?? { t: 'scalar' };
    case 'normalDensity':
    case 'uniformDensity':
      return { t: 'scalar' };
    default: {
      // a user declared function
      const decl = ctx.decls.get(fn);
      if (decl && decl.kind === 'function') {
        return {
          t: 'fn',
          dom: (decl.dom ?? []).map((d) => ({ t: 'mat', r: d, c: d })),
          cod: { t: 'scalar' },
        };
      }
      // a function the derivation defined itself: its type is its body's
      const def = ctx.defs.get(fn);
      if (def) {
        if (ctx.inferring.has(fn)) return { t: 'poly' };
        ctx.inferring.add(fn);
        const ty = inferType(ctx, def);
        ctx.inferring.delete(fn);
        return ty;
      }
      ctx.errors.push({ message: `unknown function ${fn}`, span, kind: 'unknown-function' });
      return { t: 'poly' };
    }
  }
}

function derivType(ctx: TypeContext, node: Extract<Node, { k: 'deriv' }>): Ty {
  const f = inferType(ctx, node.f);
  const wrtTypes = node.wrt.map((w) => inferType(ctx, w));
  if (node.form === 'diff') return { t: 'scalar' };
  if (node.order === 2) {
    const w = wrtTypes[0];
    if (w && isMatrix(w)) {
      unifyDim(ctx, w.r, w.c, 'in a second derivative', node.span);
      return { t: 'mat', r: w.r, c: w.c };
    }
    return { t: 'scalar' };
  }
  // a one by one matrix is a scalar that happens to be written as a product
  const scalarish = f.t === 'scalar' || (f.t === 'mat' && f.r === 1 && f.c === 1);
  if (scalarish) {
    const w = wrtTypes[0];
    if (w && isMatrix(w)) {
      if (ctx.layout === 'numerator') return { t: 'mat', r: w.c, c: w.r };
      return { t: 'mat', r: w.r, c: w.c };
    }
    return { t: 'scalar' };
  }
  // a Jacobian
  const out = f.t === 'rv' ? f.of : f;
  const w = wrtTypes[0];
  if (isMatrix(out) && w && isMatrix(w)) {
    return { t: 'mat', r: out.r, c: w.c };
  }
  return { t: 'poly' };
}

function expectType(ctx: TypeContext, node: Extract<Node, { k: 'expect' }>): Ty {
  const types = node.args.map((a) => inferType(ctx, a));
  const body = types[0] ?? { t: 'scalar' };
  if (node.op === 'E') return body;
  if (node.op === 'Var') {
    if (isMatrix(body)) return { t: 'mat', r: body.r, c: body.r };
    return { t: 'scalar' };
  }
  const second = types[1];
  if (isMatrix(body) && second && isMatrix(second)) {
    return { t: 'mat', r: body.r, c: second.r };
  }
  return { t: 'scalar' };
}

/**
 * The degree bound of an expression, in the independent sampled parameters.
 *
 * The rules are the ones of section 3.3. A leaf symbol has degree one. A
 * symbol that SAMOSA builds itself (an orthogonal matrix from a Cayley
 * transform, for instance) has the degree of its recipe.
 */
export function degreeOf(
  ctx: TypeContext,
  node: Node,
  sizes: Map<string, number>,
  defs?: Map<string, Node>,
): Deg {
  switch (node.k) {
    case 'num':
      return ZERO_DEG;
    case 'sym': {
      const def = defs?.get(node.name);
      if (def) return degreeOf(ctx, def, sizes, defs);
      if (isWhole(ctx, node.name) || ctx.ranges.has(node.name)) return ZERO_DEG;
      const info = ctx.symbols.get(node.name);
      if (info && info.source !== 'inferred') {
        const deg = recipeDegree(ctx, node.name, info.props, sizes);
        if (deg) return deg;
      }
      if (isConstantSymbol(node.name)) return ZERO_DEG;
      return LEAF_DEG;
    }
    case 'op': {
      const args = node.args.map((a) => degreeOf(ctx, a, sizes, defs));
      switch (node.op) {
        case 'add':
        case 'sub': {
          const a = args[0];
          const b = args[1];
          let n: number;
          if (a.d === 0 && b.d === 0) n = Math.max(a.n, b.n);
          else n = Math.max(a.n + b.d, b.n + a.d);
          return { n, d: a.d + b.d };
        }
        case 'neg':
          return args[0];
        case 'mul':
        case 'dot':
        case 'cross':
        case 'kron':
        case 'had':
          return { n: args[0].n + args[1].n, d: args[0].d + args[1].d };
        case 'div':
          return { n: args[0].n + args[1].d, d: args[0].d + args[1].n };
        case 'pow': {
          const [lo, hi] = wholeRange(ctx, node.args[1], sizes);
          // a negative power swaps the two degrees, so with both signs in
          // the range each side takes the larger of the two
          const up = Math.max(hi, 0);
          const down = Math.max(-lo, 0);
          return {
            n: Math.max(args[0].n * up, args[0].d * down),
            d: Math.max(args[0].d * up, args[0].n * down),
          };
        }
        case 'inv': {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: args[0].d + (size - 1) * args[0].n, d: size * args[0].n };
        }
        case 'invT': {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: args[0].d + (size - 1) * args[0].n, d: size * args[0].n };
        }
        case 'T':
        case 'dagger':
        case 'conj':
        case 'tr':
        case 'vec':
        case 'diag':
          return args[0];
        case 'adj': {
          // the entries of the adjugate are cofactors, which are determinants
          // of minors: degree (n - 1) in the entries
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: (size - 1) * args[0].n, d: (size - 1) * args[0].d };
        }
        case 'det': {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: size * args[0].n, d: size * args[0].d };
        }
        case 'norm2':
        case 'frob':
        case 'norm':
        case 'normF':
        case 'abs':
        case 'inner':
          return { n: 2 * args[0].n, d: 2 * args[0].d };
        case 'sqrtm':
          return { n: Math.ceil(args[0].n / 2), d: Math.ceil(args[0].d / 2) };
      }
      return args[0] ?? ZERO_DEG;
    }
    case 'call': {
      // det, tr and the statistical operators go through the same rules as
      // their operator forms (review 3.3): det multiplies the degree by the
      // size, tr is the degree of its argument, and a variance or a
      // covariance squares the random symbols in.
      const arg = node.args[0] ? degreeOf(ctx, node.args[0], sizes, defs) : ZERO_DEG;
      if (node.fn === 'det') {
        const size = matrixSize(ctx, node.args[0], sizes);
        return { n: size * arg.n, d: size * arg.d };
      }
      if (node.fn === 'tr' || node.fn === 'trace') return arg;
      if (node.fn === 'var' || node.fn === 'cov') {
        return { n: 2 * arg.n, d: 2 * arg.d };
      }
      // a transcendental function is not rational, so it has no rational degree
      return ZERO_DEG;
    }
    case 'deriv': {
      // the derivative of a polynomial of degree k along a direction is a
      // polynomial of degree k + 1 in the sampled symbols: the direction
      // enters linearly (review 3.3)
      const fnDef = node.f.k === 'sym' ? defs?.get(node.f.name) : undefined;
      const base = fnDef ? degreeOf(ctx, fnDef, sizes, defs) : LEAF_DEG;
      return { n: base.n + 1, d: base.d + 1 };
    }
    case 'expect': {
      const body = node.args[0] ? degreeOf(ctx, node.args[0], sizes, defs) : ZERO_DEG;
      if (node.op === 'E') return body;
      // a variance or a covariance squares the body
      return { n: 2 * body.n, d: 2 * body.d };
    }
    case 'bigop': {
      const m = bigopTerms(ctx, node, sizes);
      const before = ctx.ranges.get(node.idx);
      const first = node.lo ? wholeRange(ctx, node.lo, sizes)[0] : 1;
      ctx.ranges.set(node.idx, [first, node.hi ? wholeRange(ctx, node.hi, sizes)[1] : first]);
      const body = degreeOf(ctx, node.body, sizes, defs);
      if (before) ctx.ranges.set(node.idx, before);
      else ctx.ranges.delete(node.idx);
      // terms over different denominators meet on the product of all of them
      if (node.kind === 'sum') {
        return body.d === 0 ? body : { n: body.n + Math.max(0, m - 1) * body.d, d: m * body.d };
      }
      // a product of m factors of degree k has degree m k
      return { n: m * body.n, d: m * body.d };
    }
    case 'block': {
      // the degree of a block matrix is the largest over its cells
      let best = ZERO_DEG;
      for (const row of node.rows) {
        for (const cell of row) {
          const deg = degreeOf(ctx, cell, sizes, defs);
          if (deg.n + deg.d > best.n + best.d) best = deg;
        }
      }
      return best;
    }
    case 'piecewise': {
      // the degree of a piecewise is the largest degree of its branches
      let best = ZERO_DEG;
      for (const { value } of node.cases) {
        const deg = degreeOf(ctx, value, sizes, defs);
        if (deg.n + deg.d > best.n + best.d) best = deg;
      }
      return best;
    }
    case 'cond':
      return ZERO_DEG;
    case 'raw':
      return ZERO_DEG;
  }
}

function isConstantSymbol(name: string): boolean {
  return name === 'e' || name === '\\pi' || name === 'pi';
}

/** The degree of a symbol that SAMOSA builds with a recipe. */
function recipeDegree(ctx: TypeContext, name: string, props: Prop[], sizes: Map<string, number>): Deg | null {
  const has = (p: Prop) => props.some((x) => (typeof x === 'string' ? x === p : false));
  const info = ctx.symbols.get(name);
  const size = info && isMatrix(info.ty) ? dimSize(ctx, info.ty.r, sizes) : 3;
  if (has('orth') || has('rot')) return { n: size, d: size };
  if (has('idem') || has('proj')) return { n: 2 * size, d: size };
  if (has('unit')) return { n: 2, d: 2 };
  return null;
}

/** The evaluator refuses to unroll more terms than this (`evaluate.ts`). */
const UNROLL_CAP = 1000;

/**
 * The number of terms of a sum or a product at a size setting.
 *
 * A bound that is not a number or a dimension is a value the sampler draws,
 * so the count is taken as the most the evaluator would unroll: the degree
 * can only come out too high, never too low.
 */
function bigopTerms(ctx: TypeContext, node: Extract<Node, { k: 'bigop' }>, sizes: Map<string, number>): number {
  if (!node.hi) return UNROLL_CAP + 1;
  const first = node.lo ? wholeRange(ctx, node.lo, sizes)[0] : 1;
  return Math.max(0, wholeRange(ctx, node.hi, sizes)[1] - first + 1);
}

/** The range a whole expression can take: an exponent, or the end of a sum. */
function wholeRange(ctx: TypeContext, node: Node | undefined, sizes: Map<string, number>): [number, number] {
  const unknown: [number, number] = [-UNROLL_CAP, UNROLL_CAP];
  if (!node) return unknown;
  if (node.k === 'num') return [node.value.n / node.value.d, node.value.n / node.value.d];
  if (node.k === 'sym') {
    const range = ctx.ranges.get(node.name);
    if (range) return range;
    if (!isWhole(ctx, node.name) && !sizes.has(node.name)) return unknown;
    const size = dimSize(ctx, { v: node.name }, sizes);
    return [size, size];
  }
  if (node.k !== 'op') return unknown;
  const [a, b] = node.args.map((arg) => wholeRange(ctx, arg, sizes));
  if (node.op === 'neg') return [-a[1], -a[0]];
  if (node.op === 'add') return [a[0] + b[0], a[1] + b[1]];
  if (node.op === 'sub') return [a[0] - b[1], a[1] - b[0]];
  if (node.op === 'mul' || node.op === 'dot') {
    const products = a.flatMap((x) => b.map((y) => x * y));
    return [Math.min(...products), Math.max(...products)];
  }
  return unknown;
}

function dimSize(ctx: TypeContext, d: Dim, sizes: Map<string, number>): number {
  if (typeof d === 'number') return d;
  const root = ctx.dims.find(d.v);
  // a declaration that pins a dimension (`n = 3`) fixes it at every size,
  // which is what the word was for (review 5.5)
  const pinned = ctx.pinned[root];
  if (pinned !== undefined) return pinned;
  const fixed = fixedSize(ctx, root);
  if (fixed !== undefined) return fixed;
  const size = sizes.get(root);
  if (size !== undefined) return size;
  // a size built from others, the n+m of a block matrix
  if (/[+*]/.test(root)) {
    return builtSize(root, (name) => (ctx.dims.find(name) === root ? 3 : dimSize(ctx, { v: name }, sizes)));
  }
  return 3;
}

/** The value of a built size such as `(1+n)*m`, given the values of its names. */
function builtSize(text: string, valueOf: (name: string) => number): number {
  const parts = text.match(/[^+*()]+|[+*()]/g) ?? [];
  let at = 0;
  const factor = (): number => {
    const t = parts[at++] ?? '1';
    if (t !== '(') return /^\d+$/.test(t) ? Number(t) : valueOf(t);
    const inside = sum();
    at++;
    return inside;
  };
  const product = (): number => {
    let acc = factor();
    while (parts[at] === '*') { at++; acc *= factor(); }
    return acc;
  };
  const sum = (): number => {
    let acc = product();
    while (parts[at] === '+') { at++; acc += product(); }
    return acc;
  };
  return sum();
}

function matrixSize(ctx: TypeContext, node: Node, sizes: Map<string, number>): number {
  if (node.k === 'sym') {
    const info = ctx.symbols.get(node.name);
    if (info && isMatrix(info.ty)) return dimSize(ctx, info.ty.r, sizes);
  }
  if (node.k === 'op' && (node.op === 'T' || node.op === 'inv' || node.op === 'invT')) {
    return matrixSize(ctx, node.args[0], sizes);
  }
  // The operand of det, adj or a product is whatever its inferred type says,
  // not a default: det(AB) at n = 4 is a determinant of order 4 (review 3.3).
  const ty = inferType(ctx, node);
  if (ty.t === 'mat') return dimSize(ctx, ty.r, sizes);
  if (ty.t === 'rv' && ty.of.t === 'mat') return dimSize(ctx, ty.of.r, sizes);
  if (ty.t === 'scalar' || ty.t === 'poly') return 1;
  return 3;
}

/** The size of a dimension variable under a given size setting. */
export function dimSizeOf(ctx: TypeContext, d: Dim, sizes: Map<string, number>): number {
  return dimSize(ctx, d, sizes);
}
