import type { Field } from './fields/types.ts';
import { isGFpField } from './fields/gfp.ts';
import { isGFp2Field, GFp2Field } from './fields/gfp2.ts';
import { DualField, type DualValue } from './fields/dual.ts';
import { HyperDualField, type HyperDualValue } from './fields/hyperdual.ts';
import {
  block,
  diag as matDiag,
  hadamard,
  identity,
  inner,
  kron,
  matAdd,
  matDet,
  matInv,
  matMul,
  matPow,
  matScale,
  matSub,
  matTrace,
  norm2,
  transpose,
  vec,
  zeros,
  matSqrtm,
  DomainError,
  type Mat,
} from './linalg.ts';
import { childrenOf, type Node } from './ir.ts';
import { matNorm } from './linalg.ts';
import { degreeInVar, evaluateExpectation, ruleFor, type QuadVar } from './quadrature.ts';
import { isMatrixVal, isScalarVal, scalar, type Val } from './value.ts';
import type { Rng } from './prng.ts';
import { isZeroCell } from './types.ts';
import { indexedName, indexValue, memberName, mentionsIndex } from './indices.ts';

/**
 * The evaluation kernels.
 *
 * The IR compiles to a closure tree over a field, so the same expression can
 * be evaluated in a finite field, in float64 or at 50 digits. Common
 * subexpressions are memoized per instance by their structural hash, and a
 * definition is evaluated once per instance.
 */

export class EvalError extends Error {
  readonly where?: string;

  constructor(message: string, where?: string) {
    super(message);
    this.where = where;
  }
}

export interface EvalEnv<T> {
  field: Field<T>;
  /** the sampled values of the free symbols */
  values: Map<string, Val<T>>;
  /** the definitions, as the IR of their right hand side */
  defs: Map<string, Node>;
  /** the memoized definitions, per instance */
  memo: Map<string, Val<T>>;
  /** the random variables, with the roots of their covariances */
  quad: Map<string, QuadVar<any>>;
  /** the sizes of the current instance: the dimension variables */
  sizes: Map<string, number>;
  /** the value of every index the enclosing sums bind */
  index: Map<string, number>;
  /** the symbols that are whole numbers in this instance */
  ints: Map<string, number>;
  /** draws one member of an indexed family, `x_3` of `x_i` */
  draw?: (name: string, key: string) => Val<T> | null;
  random: Rng;
}

export function makeEnv<T>(field: Field<T>, random: Rng): EvalEnv<T> {
  return { field, values: new Map(), defs: new Map(), memo: new Map(), quad: new Map(), sizes: new Map(), index: new Map(), ints: new Map(), random };
}

/** The truth of a case condition, for the reals. */
function evalCondition<T>(f: Field<T>, node: Node, env: EvalEnv<T>): boolean {
  if (node.k !== 'cond') {
    throw new EvalError('a case condition is a relation');
  }
  const l = evalNode(f, node.lhs, env);
  const r = evalNode(f, node.rhs, env);
  const left = isScalarVal(l) ? l.v : isMatrixVal(l) && l.m.r === 1 && l.m.c === 1 ? l.m.d[0] : null;
  const right = isScalarVal(r) ? r.v : isMatrixVal(r) && r.m.r === 1 && r.m.c === 1 ? r.m.d[0] : null;
  if (left === null || right === null) {
    throw new EvalError('a case condition has to compare scalars');
  }
  const cmp = f.cmp(left, right);
  switch (node.relation) {
    case '=':
      return cmp === 0;
    case 'lt':
      return cmp < 0;
    case 'gt':
      return cmp > 0;
    case 'le':
      return cmp <= 0;
    case 'ge':
      return cmp >= 0;
    default:
      throw new EvalError('a case condition is = \\le \\ge < or >');
  }
}

/** The whole number an index letter stands for, if it stands for one. */
function letterValue(env: EvalEnv<unknown>, letter: string): number | undefined {
  return env.index.get(letter) ?? env.ints.get(letter) ?? env.sizes.get(letter);
}

/** The value of an expression that is a whole number by itself: n - 1, 2i + 1. */
function wholeValue(node: Node | undefined, env: EvalEnv<any>): number | null {
  if (!node) return null;
  if (node.k === 'num') return node.value.d === 1 ? node.value.n : null;
  if (node.k === 'sym') return letterValue(env, node.name) ?? null;
  if (node.k !== 'op') return null;
  const [a, b] = node.args.map((arg) => wholeValue(arg, env));
  if (a === null || b === null) return null;
  switch (node.op) {
    case 'neg':
      return -a;
    case 'add':
      return a + b;
    case 'sub':
      return a - b;
    case 'mul':
    case 'dot':
      return a * b;
    case 'div':
      return b !== 0 && a % b === 0 ? a / b : null;
    default:
      return null;
  }
}

/** Runs something with an index bound to a value, and puts the environment back. */
function withIndex<T, R>(env: EvalEnv<T>, name: string, value: number, run: () => R): R {
  const { values, index } = env;
  const before = values.get(name);
  const indexBefore = index.get(name);
  values.set(name, scalar(env.field.fromRational(value, 1)));
  index.set(name, value);
  try {
    return run();
  } finally {
    if (before) values.set(name, before);
    else values.delete(name);
    if (indexBefore === undefined) index.delete(name);
    else index.set(name, indexBefore);
  }
}

/** Does this expression depend on an index that is bound right now? */
function usesIndex(node: Node, env: EvalEnv<unknown>, seen: Set<string> = new Set()): boolean {
  if (node.k === 'sym') {
    if (env.index.has(node.name) || mentionsIndex(node.name, (letter) => env.index.has(letter))) return true;
    const def = env.defs.get(node.name);
    if (!def || seen.has(node.name)) return false;
    seen.add(node.name);
    return usesIndex(def, env, seen);
  }
  return childrenOf(node).some((child) => usesIndex(child, env, seen));
}

/**
 * A member of an indexed family: `x_i` under a sum over i.
 *
 * It is the family's own definition at that index, when the derivation has
 * one, and otherwise the instance the sampler draws for that index. It is
 * never the value of the name itself: that would make it a constant.
 */
function memberValue<T>(f: Field<T>, name: string, env: EvalEnv<T>): Val<T> {
  const value = (letter: string) => letterValue(env, letter);
  const parts = indexedName(name)!;
  for (const [defined, body] of env.defs) {
    const pattern = indexedName(defined);
    if (!pattern || pattern.base !== parts.base || pattern.indices.length !== parts.indices.length) continue;
    if (!pattern.indices.every((letter) => /^[A-Za-z]$/.test(letter))) continue;
    const at = parts.indices.map((expr) => indexValue(expr, value));
    if (at.some((v) => v === null)) continue;
    const run = pattern.indices.reduceRight<() => Val<T>>(
      (inner, letter, i) => () => withIndex(env, letter, at[i]!, inner),
      () => evalNode(f, body, env),
    );
    return run();
  }
  const key = memberName(name, value);
  const member = env.values.get(key) ?? env.draw?.(name, key);
  if (member) return member;
  // a name that only mentions a size is still one symbol, when nothing draws
  const fixed = mentionsIndex(name, (letter) => env.index.has(letter)) ? undefined : env.values.get(name);
  if (fixed) return fixed;
  if (env.quad.has(name)) throw new EvalError(`a sum over the random variables ${name} is not read`);
  throw new EvalError(`the family ${name} is not read here; declare ${name}`);
}

/**
 * The value of an indexed component, like `z_i` or `A_{ij}`.
 *
 * The component is not a free symbol: it is an entry of the vector or matrix
 * the base names, read with the index the enclosing sum bound in the
 * environment. A digit is a literal position; a letter is a bound variable.
 * Components are deliberately not memoized, because they depend on the
 * bound values.
 */
function componentValue<T>(f: Field<T>, node: Extract<Node, { k: 'sym' }>, env: EvalEnv<T>): Val<T> | null {
  const parts = indexedName(node.name);
  if (!parts) return null;
  const { base, indices } = parts;
  const baseVal = env.values.get(base) ?? (env.defs.has(base) ? evalNode(f, { ...node, name: base }, env) : undefined);
  if (!baseVal || baseVal.k !== 'm') return null;
  const mat = baseVal.m;
  // A_{12} is the entry in row 1 and column 2
  const list = mat.c !== 1 && indices.length === 1 && /^\d\d$/.test(indices[0]) ? [...indices[0]] : indices;
  if (list.length !== (mat.c === 1 ? 1 : 2)) return null;
  const at = list.map((expr) => indexValue(expr, (letter) => letterValue(env, letter)));
  const [row, col = 1] = at;
  if (row === null || col === null) return null;
  if (row < 1 || row > mat.r || col < 1 || col > mat.c) {
    // a larger size may have this entry
    throw new DomainError(`${base} has no entry ${at.join(', ')} at this size`);
  }
  return scalar(mat.d[(row - 1) * mat.c + col - 1]);
}

function requireMatrix<T>(val: Val<T>, what: string): Mat<T> {
  if (isMatrixVal(val)) return val.m;
  throw new EvalError(`${what} needs a matrix, but got a scalar`);
}

function requireScalar<T>(val: Val<T>, what: string): T {
  if (isScalarVal(val)) return val.v;
  throw new EvalError(`${what} needs a scalar, but got a ${val.m.r} by ${val.m.c} matrix`);
}

/** A scalar cell of a block matrix is a 1 by 1 matrix (review 4.3). */
function cellMatrix<T>(val: Val<T>): Mat<T> {
  if (isScalarVal(val)) return { r: 1, c: 1, d: [val.v] };
  return requireMatrix(val, 'a matrix entry');
}

/** Evaluates an expression. */
export function evalNode<T>(f: Field<T>, node: Node, env: EvalEnv<T>): Val<T> {
  switch (node.k) {
    case 'num':
      return scalar(f.fromRational(node.value.n, node.value.d));
    case 'sym': {
      // x_i under a sum over i, and x_{n+1} where n is a size
      const member = mentionsIndex(node.name, (letter) => env.index.has(letter) || env.ints.has(letter));
      const direct = member ? undefined : env.values.get(node.name);
      if (direct) return direct;
      const def = env.defs.get(node.name);
      if (def) {
        // a definition written with a bound index has a value for each one
        const varies = env.index.size > 0 && usesIndex(def, env);
        const cached = varies ? undefined : env.memo.get(node.name);
        if (cached) return cached;
        const value = evalNode(f, def, env);
        if (!varies) env.memo.set(node.name, value);
        return value;
      }
      // a component of a declared vector or matrix, not a free symbol
      const component = componentValue(f, node, env);
      if (component) return component;
      if (member) return memberValue(f, node.name, env);
      throw new EvalError(`no value for ${node.name}`);
    }
    case 'op':
      if (node.op === 'pow' && node.args[1]?.k === 'num' && node.args[1].value.d !== 1) {
        return rationalPower(f, evalNode(f, node.args[0], env), node.args[1].value);
      }
      if (node.op === 'pow') return power(f, node, env);
      return evalOp(f, node.op, node.args.map((a) => evalNode(f, a, env)), env);
    case 'call': {
      if (node.fn === 'var' || node.fn === 'cov') {
        // the variance and the covariance are expectations
        const over = node.args[0]?.k === 'sym' ? [node.args[0].name] : [];
        return evalExpect(f, { k: 'expect', op: node.fn === 'var' ? 'Var' : 'Cov', args: node.args, over, span: node.span }, env);
      }
      if (node.fn === 'factorial' || node.fn === 'binom') return counting(f, node, env);
      return evalCall(f, node.fn, node.args.map((a) => evalNode(f, a, env)), env);
    }
    case 'deriv':
      throw new EvalError('a derivative is checked by the verdict engine, not evaluated directly');
    case 'expect':
      return evalExpect(f, node, env);
    case 'bigop': {
      // a bound is a whole number: a literal, a size of the instance, an
      // outer index, or arithmetic on those
      const bound = (node: Node): number => {
        const value = wholeValue(node, env);
        if (value === null) throw new EvalError('the range of the sum is not read as whole numbers');
        return value;
      };
      if (node.hi === null) {
        throw new EvalError('the range of the sum is not given');
      }
      const lo = node.lo ? bound(node.lo) : 1;
      const hi = bound(node.hi);
      // an unrolled sum is a polynomial of the body, and the row is honest
      // about that degree only while the range is small: a random scalar
      // bound used to unroll billions of terms and hang the engine
      const UNROLL_CAP = 1000;
      if (hi - lo > UNROLL_CAP) {
        throw new EvalError(`the sum from ${lo} to ${hi} is too long to unroll`);
      }
      if (hi < lo - 1) {
        throw new EvalError(`the sum from ${lo} to ${hi} runs backwards`);
      }
      let acc: Val<T> | null = null;
      for (let i = lo; i <= hi; i++) {
        const term = withIndex(env, node.idx, i, () => evalNode(f, node.body, env));
        // a product multiplies its factors in order, left to right
        acc = acc === null ? term : evalOp(f, node.kind === 'prod' ? 'mul' : 'add', [acc, term], env);
      }
      // the empty sum is zero and the empty product is one
      if (!acc) return scalar(node.kind === 'prod' ? f.one : f.zero);
      return acc;
    }
    case 'piecewise': {
      // a piecewise expression needs an order on the conditions, which a
      // finite field has not: it is checked over the reals only
      if (isGFpField(f)) {
        throw new EvalError('a piecewise expression is checked over the reals only');
      }
      for (const branch of node.cases) {
        if (branch.condition === null) {
          return evalNode(f, branch.value, env);
        }
        if (evalCondition(f, branch.condition, env)) {
          return evalNode(f, branch.value, env);
        }
      }
      throw new EvalError('no case of the piecewise applies');
    }
    case 'cond':
      // a condition is read by the case that owns it, not evaluated as a value
      throw new EvalError('a case condition is not a value');
    case 'block': {
      const mats = node.rows.map((row) => row.map((cell) => (isZeroCell(cell) ? null : cellMatrix(evalNode(f, cell, env)))));
      // a zero takes the height of its row and the width of its column
      const height = (i: number) => mats[i].find((m) => m)?.r ?? 1;
      const width = (j: number) => mats.map((row) => row[j]).find((m) => m)?.c ?? 1;
      return { k: 'm', m: block(mats.map((row, i) => row.map((m, j) => m ?? zeros<T>(height(i), width(j), f.zero)))) };
    }
    case 'raw':
      throw new EvalError(`unsupported construct: ${node.text}`);
  }
}

/** The highest whole power the engine multiplies out. */
const POWER_CAP = 1000;

/**
 * x^k for a whole k, which is exact over any field, and x^y for a real y,
 * which is exp(y log x) and needs a positive base.
 */
function power<T>(f: Field<T>, node: Extract<Node, { k: 'op' }>, env: EvalEnv<T>): Val<T> {
  const base = evalNode(f, node.args[0], env);
  const k = wholeValue(node.args[1], env);
  if (k !== null) {
    if (Math.abs(k) > POWER_CAP) throw new EvalError(`the power ${k} is not read, it is too high`);
    const raised = evalOp(f, 'pow', [base, scalar(f.fromRational(Math.abs(k), 1))], env, Math.abs(k));
    return k < 0 ? evalOp(f, 'inv', [raised], env) : raised;
  }
  const x = scalarOf(base);
  const y = scalarOf(evalNode(f, node.args[1], env));
  if (x === null || y === null) throw new EvalError('a matrix to a power that is not a whole number is not read');
  if (isGFpField(f) || isGFp2Field(f)) throw new EvalError('a real power is not read over a finite field');
  if (f.cmp(x, f.zero) <= 0) throw new DomainError('a real power of a number that is not positive');
  return scalar(f.exp(f.mul(y, f.log(x))));
}

/** n! and the binomial coefficient, of whole numbers. */
function counting<T>(f: Field<T>, node: Extract<Node, { k: 'call' }>, env: EvalEnv<T>): Val<T> {
  const [n, k] = node.args.map((arg) => wholeValue(arg, env));
  const what = node.fn === 'binom' ? 'a binomial coefficient' : 'a factorial';
  if (n === null || k === null) throw new EvalError(`${what} is not read for anything but whole numbers`);
  if (n < 0 || n > POWER_CAP) throw new DomainError(`${what} of ${n}`);
  let acc = f.one;
  if (node.fn === 'factorial') {
    for (let i = 2; i <= n; i++) acc = f.mul(acc, f.fromRational(i, 1));
    return scalar(acc);
  }
  if (k < 0 || k > n) return scalar(f.zero);
  for (let i = 1; i <= k; i++) acc = f.div(f.mul(acc, f.fromRational(n - k + i, 1)), f.fromRational(i, 1));
  return scalar(acc);
}

/**
 * x^{p/q} over the reals: |x|^{p/q}, with the sign of x kept when q is odd,
 * so the cube root of -8 is -2. An even root of a negative number is not
 * defined, and that is a domain error, not a number.
 */
function rationalPower<T>(f: Field<T>, base: Val<T>, r: { n: number; d: number }): Val<T> {
  const x = scalarOf(base);
  if (x === null) throw new EvalError(`the matrix power ${r.n}/${r.d} is not read; only the square root is`);
  const sign = f.cmp(x, f.zero);
  if (sign === 0) {
    if (r.n > 0) return scalar(f.zero);
    throw new DomainError('a negative power of zero');
  }
  const magnitude = f.exp(f.mul(f.fromRational(r.n, r.d), f.log(f.abs(x))));
  if (sign > 0) return scalar(magnitude);
  if (r.d % 2 === 0) throw new DomainError('an even root of a negative number');
  return scalar(Math.abs(r.n) % 2 === 0 ? magnitude : f.neg(magnitude));
}

/** A 1 by 1 matrix behaves like a scalar in the arithmetic operations. */
function scalarOf<T>(val: Val<T>): T | null {
  if (isScalarVal(val)) return val.v;
  if (val.m.r === 1 && val.m.c === 1) return val.m.d[0];
  return null;
}

/**
 * The expectation of an expression, by the rational quadrature.
 *
 * The body has to be a polynomial in the random variable, and the rule has
 * to be exact for that degree. Otherwise the answer would be an
 * approximation, and SAMOSA does not hand out approximations.
 */
function evalExpect<T>(f: Field<T>, node: Extract<Node, { k: 'expect' }>, env: EvalEnv<T>): Val<T> {
  const names = node.over.length ? node.over : [...env.quad.keys()];
  const vars: QuadVar<T>[] = [];
  for (const name of names) {
    const v = env.quad.get(name);
    if (!v) throw new EvalError(`the distribution of ${name} is not known`);
    vars.push(v);
  }
  if (!vars.length) throw new EvalError('an expectation needs a random variable');

  /** E[body], with the cheapest rule that is exact for each variable */
  const integrate = (body: Node): Val<T> => {
    const sized = vars.map((v) => {
      const degree = degreeInVar(body, v.name);
      const rule = Number.isFinite(degree) ? ruleFor(v.rule, degree) : v.rule;
      if (!Number.isFinite(degree) || degree > rule.degree) {
        throw new EvalError(`the expectation of ${v.name} is not a polynomial of degree at most ${rule.degree}`);
      }
      return { ...v, rule };
    });
    return evaluateExpectation(f, body, sized, (n, values) => {
      const merged = new Map(env.values);
      for (const [name, value] of values) merged.set(name, value);
      return evalNode(f, n, { ...env, values: merged, memo: new Map() });
    });
  };

  const first = node.args[0];
  if (!first) throw new EvalError('an expectation needs something to average');
  if (node.op === 'E') return integrate(first);

  // Var[g] = E[g g^T] - E[g] E[g]^T and Cov[g, h] = E[g h^T] - E[g] E[h]^T.
  // Both are exact for any polynomial g and h, where centring a copy of the
  // argument only worked for a bare symbol: Var(A x) and Var(x + y) were
  // averaged without their mean.
  const second = node.op === 'Cov' ? node.args[1] : first;
  if (!second) throw new EvalError('a covariance needs two variables');
  const transposed: Node = { k: 'op', op: 'T', args: [second], span: second.span };
  const outer: Node = { k: 'op', op: 'mul', args: [first, transposed], span: node.span };
  const both = integrate(outer);
  const meanFirst = integrate(first);
  const meanSecond = first === second ? meanFirst : integrate(second);
  const product = evalOp(f, 'mul', [meanFirst, evalOp(f, 'T', [meanSecond], env)], env);
  return evalOp(f, 'sub', [both, product], env);
}

function evalOp<T>(f: Field<T>, op: string, args: Val<T>[], _env: EvalEnv<T>, exponent = 2): Val<T> {
  switch (op) {
    case 'add':
    case 'sub': {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(op === 'add' ? f.add(sa, sb) : f.sub(sa, sb));
      }
      // a scalar added to a matrix is a broadcast: the scalar is added to
      // every entry of the matrix, like any NumPy would
      if (sa !== null && isMatrixVal(b)) {
        const d = b.m.d.slice();
        for (let i = 0; i < d.length; i++) d[i] = op === 'add' ? f.add(sa, d[i]) : f.sub(sa, d[i]);
        return { k: 'm', m: { r: b.m.r, c: b.m.c, d } };
      }
      if (sb !== null && isMatrixVal(a)) {
        const d = a.m.d.slice();
        for (let i = 0; i < d.length; i++) d[i] = op === 'add' ? f.add(d[i], sb) : f.sub(d[i], sb);
        return { k: 'm', m: { r: a.m.r, c: a.m.c, d } };
      }
      const ma = requireMatrix(a, 'a sum');
      const mb = requireMatrix(b, 'a sum');
      if (ma.r !== mb.r || ma.c !== mb.c) {
        throw new EvalError(`shape mismatch in a sum: ${ma.r} by ${ma.c} and ${mb.r} by ${mb.c}`);
      }
      return { k: 'm', m: op === 'add' ? matAdd(f, ma, mb) : matSub(f, ma, mb) };
    }
    case 'neg': {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.neg(a.v));
      return { k: 'm', m: matScale(f, f.neg(f.one), requireMatrix(a, 'a negation')) };
    }
    case 'mul': {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(f.mul(sa, sb));
      }
      if (sa !== null && isMatrixVal(b)) return { k: 'm', m: matScale(f, sa, b.m) };
      if (sb !== null && isMatrixVal(a)) return { k: 'm', m: matScale(f, sb, a.m) };
      const ma = requireMatrix(a, 'a product');
      const mb = requireMatrix(b, 'a product');
      if (ma.c !== mb.r) {
        throw new EvalError(`shape mismatch in a product: ${ma.r} by ${ma.c} times ${mb.r} by ${mb.c}`);
      }
      return { k: 'm', m: matMul(f, ma, mb) };
    }
    case 'div': {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(f.div(sa, sb));
      }
      if (isMatrixVal(a) && sb !== null) {
        return { k: 'm', m: matScale(f, f.inv(sb), a.m) };
      }
      const ma = requireMatrix(a, 'a quotient');
      const mb = requireMatrix(b, 'a quotient');
      const inv = matInv(f, mb);
      return { k: 'm', m: matMul(f, ma, inv) };
    }
    case 'pow': {
      const a = args[0];
      const k = exponent;
      if (isScalarVal(a)) {
        let acc = f.one;
        for (let i = 0; i < k; i++) acc = f.mul(acc, a.v);
        return scalar(acc);
      }
      return { k: 'm', m: matPow(f, requireMatrix(a, 'a power'), k) };
    }
    case 'inv': {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.inv(a.v));
      return { k: 'm', m: matInv(f, requireMatrix(a, 'an inverse')) };
    }
    case 'invT': {
      const a = requireMatrix(args[0], 'an inverse transpose');
      return { k: 'm', m: matInv(f, transpose(a)) };
    }
    case 'dagger': {
      // the adjoint: conjugate transpose; on a real field it is the transpose
      const a = args[0];
      const conjugated = conjVal(f, a);
      if (isScalarVal(conjugated)) return conjugated;
      return { k: 'm', m: transpose(conjugated.m) };
    }
    case 'T': {
      const a = args[0];
      if (isScalarVal(a)) return scalar(a.v);
      return { k: 'm', m: transpose(a.m) };
    }
    case 'tr':
      return scalar(matTrace(f, requireMatrix(args[0], 'a trace')));
    case 'det':
      return scalar(matDet(f, requireMatrix(args[0], 'a determinant')));
    case 'adj': {
      const a = requireMatrix(args[0], 'an adjugate');
      const n = a.r;
      const cofactors = zeros<T>(n, n, f.zero);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const minor = zeros<T>(n - 1, n - 1, f.zero);
          for (let r = 0; r < n - 1; r++) {
            for (let c = 0; c < n - 1; c++) {
              const sr = r < i ? r : r + 1;
              const sc = c < j ? c : c + 1;
              minor.d[r * (n - 1) + c] = a.d[sr * n + sc];
            }
          }
          const det = n === 1 ? f.one : matDet(f, minor);
          cofactors.d[j * n + i] = (i + j) % 2 === 0 ? det : f.neg(det);
        }
      }
      return { k: 'm', m: cofactors };
    }
    case 'dot':
      // the types make an inner product or a product of it before it gets here
      return evalOp(f, args.every((a) => isMatrixVal(a) && a.m.c === 1 && a.m.r > 1) ? 'inner' : 'mul', args, _env);
    case 'cross': {
      const a = args[0];
      const b = args[1];
      if (isMatrixVal(a) && isMatrixVal(b) && a.m.r === 3 && a.m.c === 1 && b.m.r === 3 && b.m.c === 1) {
        const [a1, a2, a3] = a.m.d;
        const [b1, b2, b3] = b.m.d;
        const d = [
          f.sub(f.mul(a2, b3), f.mul(a3, b2)),
          f.sub(f.mul(a3, b1), f.mul(a1, b3)),
          f.sub(f.mul(a1, b2), f.mul(a2, b1)),
        ];
        return { k: 'm', m: { r: 3, c: 1, d } };
      }
      return evalOp(f, 'mul', args, _env);
    }
    case 'kron':
      return { k: 'm', m: kron(f, requireMatrix(args[0], 'a Kronecker product'), requireMatrix(args[1], 'a Kronecker product')) };
    case 'had':
      return { k: 'm', m: hadamard(f, requireMatrix(args[0], 'an element wise product'), requireMatrix(args[1], 'an element wise product')) };
    case 'inner':
      return scalar(inner(f, requireMatrix(args[0], 'an inner product'), requireMatrix(args[1], 'an inner product')));
    case 'norm2':
      return scalar(norm2(f, requireMatrix(args[0], 'a squared norm')));
    case 'frob':
      return scalar(norm2(f, requireMatrix(args[0], 'a Frobenius norm')));
    case 'norm':
      return scalar(matNorm(f, requireMatrix(args[0], 'a norm')));
    case 'normF':
      return scalar(f.sqrt(norm2(f, requireMatrix(args[0], 'a Frobenius norm'))));
    case 'vec':
      return { k: 'm', m: vec(requireMatrix(args[0], 'a vectorisation')) };
    case 'diag':
      return { k: 'm', m: matDiag(f, requireMatrix(args[0], 'a diagonal')) };
    case 'abs': {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.abs(a.v));
      const one = scalarOf(a);
      if (one === null) throw new EvalError('the bars around a matrix are its determinant, not an absolute value');
      return scalar(f.abs(one));
    }
    case 'sqrtm': {
      // a scalar square root is exact element wise. A matrix square root is
      // the Denman-Beavers iteration (review 4.2), never again the identity
      // that the old matPow(f, a, 0) returned.
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.sqrt(a.v));
      return { k: 'm', m: matSqrtm(f, requireMatrix(a, 'a matrix square root')) };
    }
    default:
      throw new EvalError(`unknown operation ${op}`);
  }
}

function evalCall<T>(f: Field<T>, fn: string, args: Val<T>[], env: EvalEnv<T>): Val<T> {
  const a0 = args[0];
  switch (fn) {
    case 'sqrt': {
      // the square root of a matrix is the matrix square root, not the
      // entrywise root (review 4.2): the Gaussian and Mahalanobis reading
      // of sqrt(Sigma) sqrt(Sigma) = Sigma is the one people write
      if (isMatrixVal(a0)) return { k: 'm', m: matSqrtm(f, a0.m) };
      return scalar(f.sqrt(requireScalar(a0, 'a square root')));
    }
    case 'exp':
    case 'log':
    case 'ln':
    case 'sin':
    case 'cos':
    case 'tan':
    case 'tanh':
    case 'sigmoid':
    case 'relu': {
      // these act element wise, on a scalar or on a matrix
      const unary = (x: T): T => {
        if (fn === 'exp') return f.exp(x);
        if (fn === 'log' || fn === 'ln') return f.log(x);
        if (fn === 'sin') return f.sin(x);
        if (fn === 'cos') return f.cos(x);
        if (fn === 'tan') return f.div(f.sin(x), f.cos(x));
        if (fn === 'tanh') return f.tanh(x);
        if (fn === 'sigmoid') return f.div(f.one, f.add(f.one, f.exp(f.neg(x))));
        return f.cmp(x, f.zero) > 0 ? x : f.zero;
      };
      if (isScalarVal(a0)) return scalar(unary(a0.v));
      const m = a0.m;
      return { k: 'm', m: { r: m.r, c: m.c, d: m.d.map(unary) } };
    }
    case 'softmax': {
      const m = requireMatrix(a0, 'a softmax');
      const max = m.d.reduce((acc, v) => (f.cmp(v, acc) > 0 ? v : acc), f.neg(f.one));
      let sum = f.zero;
      const exps = m.d.map((v) => f.exp(f.sub(v, max)));
      for (const e of exps) sum = f.add(sum, e);
      return { k: 'm', m: { r: m.r, c: m.c, d: exps.map((e) => f.div(e, sum)) } };
    }
    case 'conj':
      return conjVal(f, a0);
    case 'det':
      return scalar(matDet(f, requireMatrix(a0, 'a determinant')));
    case 'tr':
    case 'trace':
      return scalar(matTrace(f, requireMatrix(a0, 'a trace')));
    case 'logdet': {
      const m = requireMatrix(a0, 'a log determinant');
      return scalar(f.log(matDet(f, m)));
    }
    case 'norm1':
    case 'normInf': {
      const m = cellMatrix(a0);
      if (m.r > 1 && m.c > 1) throw new EvalError('this norm is not read for a matrix, only for a vector');
      return scalar(
        m.d.map((x) => f.abs(x)).reduce((acc, x) => (fn === 'norm1' ? f.add(acc, x) : f.cmp(x, acc) > 0 ? x : acc), f.zero),
      );
    }
    case 'normalDensity': {
      // N(x; mu, Sigma), for a vector or a scalar
      if (args.length !== 3) throw new EvalError('a Gaussian density is not read without its point, its mean and its covariance');
      const [x, mu, sigma] = args.map((a) => cellMatrix(a));
      const diff = matSub(f, x, mu);
      const quad = inner(f, diff, matMul(f, matInv(f, sigma), diff));
      // log((2 pi)^n det Sigma), and the whole of it over minus two
      const logDet = f.add(f.log(matDet(f, sigma)), f.mul(f.fromRational(x.r, 1), f.log(f.mul(f.fromRational(2, 1), f.pi))));
      return scalar(f.exp(f.mul(f.fromRational(-1, 2), f.add(logDet, quad))));
    }
    case 'uniformDensity':
      throw new EvalError('the uniform density is not read');
    default: {
      // a function the derivation defined itself: apply it, binding its
      // parameters to the arguments
      const body = env.defs.get(fn);
      if (body) {
        const params = (env.defs as import('./ir.ts').Defs).params?.get(fn) ?? [];
        if (params.length !== args.length) {
          throw new EvalError(`${fn} takes ${params.length} arguments, got ${args.length}`);
        }
        const saved = new Map<string, Val<T> | undefined>();
        params.forEach((param, i) => {
          saved.set(param, env.values.get(param));
          env.memo.delete(param);
          env.values.set(param, args[i]);
        });
        try {
          return evalNode(f, body, env);
        } finally {
          params.forEach((param) => {
            const before = saved.get(param);
            if (before === undefined) env.values.delete(param);
            else env.values.set(param, before);
            env.memo.delete(param);
          });
        }
      }
      throw new EvalError(`unknown function ${fn}`);
    }
  }
}

/**
 * The conjugation of a field element.
 *
 * On GF(p^2) the conjugate is a + bi becoming a - bi (the Frobenius image).
 * On every other field (GF(p), the reals, the decimals) an element is its
 * own conjugate, so this is the identity there.
 */
export function conjScalarVal<T>(f: Field<T>, x: T): T {
  if (isGFp2Field(f)) return (f as unknown as GFp2Field).conj(x as never) as never;
  return x;
}

/** Element-wise conjugation of a value. */
export function conjVal<T>(f: Field<T>, v: Val<T>): Val<T> {
  if (isScalarVal(v)) return { k: 's', v: conjScalarVal(f, v.v) };
  return { k: 'm', m: { r: v.m.r, c: v.m.c, d: v.m.d.map((x) => conjScalarVal(f, x)) } };
}

/** The identity matrix of a size, for the polymorphic symbols. */
export function eyeMatrix<T>(f: Field<T>, n: number): Mat<T> {
  return identity<T>(n, f.one, f.zero);
}

// ---------------------------------------------------------------- derivatives

function toDual<T>(f: Field<T>, m: Mat<T>): Mat<DualValue> {
  return { r: m.r, c: m.c, d: m.d.map((x) => ({ v: x, t: f.zero })) };
}

function toHyperDual<T>(f: Field<T>, m: Mat<T>): Mat<HyperDualValue> {
  return {
    r: m.r,
    c: m.c,
    d: m.d.map((x) => ({ v: x, e1: f.zero, e2: f.zero, e12: f.zero })),
  };
}

/** The family draws of an environment, as constants of a dual field. */
function lifted<T, D>(env: EvalEnv<T>, lift: (v: T) => D): EvalEnv<D>['draw'] {
  return (name, key) => {
    const val = env.draw?.(name, key);
    if (!val) return null;
    return isScalarVal(val) ? scalar(lift(val.v)) : { k: 'm', m: { ...val.m, d: val.m.d.map(lift) } };
  };
}

function dualEnv<T>(env: EvalEnv<T>, dual: DualField<Field<T>>): EvalEnv<DualValue> {
  const values = new Map<string, Val<DualValue>>();
  for (const [name, val] of env.values) {
    if (isScalarVal(val)) values.set(name, scalar({ v: val.v, t: dual.base.zero }));
    else values.set(name, { k: 'm', m: toDual(dual.base, val.m) });
  }
  return { field: dual, values, defs: env.defs, memo: new Map(), quad: new Map(), sizes: env.sizes, index: new Map(env.index), ints: env.ints, draw: lifted(env, (v) => ({ v, t: dual.base.zero })), random: env.random };
}

function hyperEnv<T>(env: EvalEnv<T>, hyper: HyperDualField<Field<T>>): EvalEnv<HyperDualValue> {
  const values = new Map<string, Val<HyperDualValue>>();
  for (const [name, val] of env.values) {
    if (isScalarVal(val)) {
      values.set(name, scalar({ v: val.v, e1: hyper.base.zero, e2: hyper.base.zero, e12: hyper.base.zero }));
    } else {
      values.set(name, { k: 'm', m: toHyperDual(hyper.base, val.m) });
    }
  }
  return { field: hyper, values, defs: env.defs, memo: new Map(), quad: new Map(), sizes: env.sizes, index: new Map(env.index), ints: env.ints, draw: lifted(env, (v) => ({ v, e1: hyper.base.zero, e2: hyper.base.zero, e12: hyper.base.zero })), random: env.random };
}

/**
 * The directional derivative of a function, computed with dual numbers.
 *
 * The direction is a random vector with the shape of the variable, so the
 * result is the tangent of f at the sampled point, in that direction.
 */
export function directionalDerivative<T>(
  base: Field<T>,
  fnNode: Node,
  env: EvalEnv<T>,
  wrtName: string,
  baseValue: Val<T>,
  direction: Val<T>,
): Val<T> {
  const dual = new DualField(base);
  const dEnv = dualEnv(env, dual);
  if (isScalarVal(baseValue) && isScalarVal(direction)) {
    dEnv.values.set(wrtName, scalar({ v: baseValue.v, t: direction.v }));
  } else {
    const bm = isMatrixVal(baseValue) ? baseValue.m : { r: 1, c: 1, d: [baseValue.v] };
    const dm = isMatrixVal(direction) ? direction.m : { r: 1, c: 1, d: [direction.v] };
    const dMat = toDual(base, bm);
    for (let i = 0; i < dMat.d.length; i++) dMat.d[i] = { v: dMat.d[i].v, t: dm.d[i] };
    dEnv.values.set(wrtName, { k: 'm', m: dMat });
  }
  const result = evalNode(dual, fnNode, dEnv);
  if (isScalarVal(result)) return scalar(result.v.t);
  return { k: 'm', m: { r: result.m.r, c: result.m.c, d: result.m.d.map((x) => x.t) } };
}

/**
 * The mixed second directional derivative, computed with hyper-dual numbers.
 *
 * f12 is the value of v' H w, the mixed second derivative of f in the two
 * directions.
 */
export function mixedSecondDerivative<T>(
  base: Field<T>,
  fnNode: Node,
  env: EvalEnv<T>,
  wrtName: string,
  baseValue: Val<T>,
  v: Val<T>,
  w: Val<T>,
): Val<T> {
  const hyper = new HyperDualField(base);
  const hEnv = hyperEnv(env, hyper);
  if (isScalarVal(baseValue) && isScalarVal(v) && isScalarVal(w)) {
    hEnv.values.set(
      wrtName,
      scalar({ v: baseValue.v, e1: v.v, e2: w.v, e12: base.zero }),
    );
  } else {
    const bm = isMatrixVal(baseValue) ? baseValue.m : { r: 1, c: 1, d: [baseValue.v] };
    const vm = isMatrixVal(v) ? v.m : { r: 1, c: 1, d: [v.v] };
    const wm = isMatrixVal(w) ? w.m : { r: 1, c: 1, d: [w.v] };
    const hMat = toHyperDual(base, bm);
    for (let i = 0; i < hMat.d.length; i++) {
      hMat.d[i] = { v: hMat.d[i].v, e1: vm.d[i], e2: wm.d[i], e12: base.zero };
    }
    hEnv.values.set(wrtName, { k: 'm', m: hMat });
  }
  const result = evalNode(hyper, fnNode, hEnv);
  if (isScalarVal(result)) return scalar(result.v.e12);
  return { k: 'm', m: { r: result.m.r, c: result.m.c, d: result.m.d.map((x) => x.e12) } };
}
