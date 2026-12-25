import type { Rational } from './rational.ts';

/** A UTF-16 range into the source text. */
export type Span = { from: number; to: number };

export type Op =
  | 'add'
  | 'sub'
  | 'neg'
  | 'mul'
  | 'div'
  | 'pow'
  | 'inv'
  | 'invT'
  | 'T'
  | 'dagger'
  | 'conj'
  | 'tr'
  | 'det'
  | 'adj'
  | 'kron'
  /** \\times: the cross product of two vectors of size 3, a product otherwise */
  | 'cross'
  /** \\cdot: the inner product of two vectors, a product otherwise */
  | 'dot'
  | 'had'
  | 'inner'
  | 'norm2'
  | 'frob'
  | 'norm'
  | 'normF'
  | 'vec'
  | 'diag'
  | 'abs'
  | 'sqrtm';

export type Node = (
  | { k: 'num'; value: Rational; span: Span }
  | { k: 'sym'; name: string; display: string; span: Span }
  | { k: 'op'; op: Op; args: Node[]; span: Span }
  | { k: 'call'; fn: string; args: Node[]; span: Span }
  | {
      k: 'deriv';
      f: Node;
      wrt: Node[];
      order: 1 | 2;
      form: 'grad' | 'jac' | 'hess' | 'diff';
      span: Span;
    }
  | { k: 'expect'; op: 'E' | 'Var' | 'Cov'; args: Node[]; over: string[]; span: Span }
  | {
      k: 'bigop';
      kind: 'sum' | 'prod';
      idx: string;
      lo: Node | null;
      hi: Node | null;
      body: Node;
      span: Span;
    }
  | { k: 'block'; rows: Node[][]; span: Span }
  | { k: 'piecewise'; cases: Array<{ condition: Node | null; value: Node }>; span: Span }
  | { k: 'cond'; lhs: Node; relation: Relation; rhs: Node; span: Span }
  | { k: 'raw'; text: string; span: Span }
) & {
  /** how an ambiguous notation was read; the type pass turns it into a chip */
  note?: string;
};

/** A definition, with the parameter names for calls. */
export type Defs = Map<string, Node> & { params?: Map<string, string[]> };

export type Relation =
  | '='
  | ':='
  | '=>'
  | '<=>'
  | 'propto'
  | 'le'
  | 'ge'
  | 'lt'
  | 'gt'
  | 'approx'
  | 'sim'
  | 'other';

export interface Assertion {
  lhs?: Node;
  relation: Relation;
  rhs?: Node;
  /** the raw relation text, for messages */
  relText: string;
  lhsSpan?: Span;
  rhsSpan?: Span;
}

export interface RowPart extends Assertion {
  span: Span;
  /** set when the row reads "premise => conclusion" */
  premise?: Assertion;
  conclusion?: Assertion;
  /** for a proportionality, the variable it is taken in */
  proportionalTo?: string;
}

export interface ParsedRow {
  /** index of the row inside the document */
  index: number;
  span: Span;
  parts: RowPart[];
  annotation?: string;
  /** true when the row had no mathematical content */
  prose?: boolean;
  /** the row could not be read, and this is why */
  error?: ParseError;
}

export interface ParseError {
  message: string;
  span: Span;
}

export class ParseFailure extends Error {
  readonly span: Span;

  constructor(message: string, span: Span) {
    super(message);
    this.span = span;
  }
}

/** The nodes directly below a node, in reading order. */
export function childrenOf(node: Node): Node[] {
  switch (node.k) {
    case 'op':
    case 'call':
    case 'expect':
      return node.args;
    case 'deriv':
      return [node.f, ...node.wrt];
    case 'bigop':
      return [node.lo, node.hi, node.body].filter((n) => n !== null);
    case 'block':
      return node.rows.flat();
    case 'piecewise':
      return node.cases.flatMap(({ condition, value }) => (condition ? [value, condition] : [value]));
    case 'cond':
      return [node.lhs, node.rhs];
    default:
      return [];
  }
}
