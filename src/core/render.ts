import type { Node } from './ir.ts';
import { toDisplay } from './notation.ts';

/**
 * Rendering the IR back to LaTeX.
 *
 * Two uses: the quick fixes need to show what the corrected step would look
 * like, and the round trip property test needs to check that IR to LaTeX to
 * IR is stable.
 */

export function renderNode(node: Node): string {
  switch (node.k) {
    case 'num': {
      const v = node.value;
      if (v.d === 1) return String(v.n);
      if (v.d < 0) return `-${-v.n}/${-v.d}`;
      return `\\frac{${v.n}}{${v.d}}`;
    }
    case 'sym':
      return renderSymbol(node.name);
    case 'op':
      return renderOp(node);
    case 'call':
      return renderCall(node.fn, node.args.map(renderNode));
    case 'deriv': {
      const wrt = node.wrt.map((w) => `\\partial ${renderNode(w)}`).join(' ');
      return `\\frac{\\partial${node.order === 2 ? '^2' : ''} ${renderNode(node.f)}}{${wrt}}`;
    }
    case 'expect': {
      const op = node.op === 'E' ? '\\mathbb{E}' : node.op === 'Var' ? '\\operatorname{Var}' : '\\operatorname{Cov}';
      return `${op}\\left[${node.args.map(renderNode).join(', ')}\\right]`;
    }
    case 'bigop': {
      const op = node.kind === 'sum' ? '\\sum' : '\\prod';
      const lo = node.lo ? renderNode(node.lo) : '';
      const hi = node.hi ? renderNode(node.hi) : '';
      return `${op}_{${node.idx}=${lo}}^{${hi}} ${renderNode(node.body)}`;
    }
    case 'block': {
      const rows = node.rows.map((row) => row.map(renderNode).join(' & ')).join(' \\\\ ');
      return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
    }
    case 'piecewise': {
      const rows = node.cases
        .map(({ condition, value }) =>
          condition
            ? `${renderNode(value)} & ${renderNodeCond(condition)}`
            : `${renderNode(value)} & otherwise`,
        )
        .join(' \\\\ ');
      return `\\begin{cases} ${rows} \\end{cases}`;
    }
    case 'raw':
      return node.text;
    default:
      return '';
  }
}

/** The functions LaTeX has a command for; the others are set upright by name. */
const COMMANDS = new Set(['det', 'exp', 'log', 'ln', 'sin', 'cos', 'tan', 'tanh', 'sinh', 'cosh', 'min', 'max']);

function renderCall(fn: string, args: string[]): string {
  if (fn === 'binom') return `\\binom{${args[0]}}{${args[1]}}`;
  if (fn === 'factorial') return `\\left(${args[0]}\\right)!`;
  if (fn === 'sqrt') return `\\sqrt{${args[0]}}`;
  if (fn === 'norm1') return `\\left\\|${args[0]}\\right\\|_1`;
  if (fn === 'normInf') return `\\left\\|${args[0]}\\right\\|_{\\infty}`;
  const name =
    fn === 'sigmoid' ? '\\sigma'
    : fn === 'normalDensity' ? '\\mathcal{N}'
    : fn === 'uniformDensity' ? '\\mathcal{U}'
    : COMMANDS.has(fn) ? `\\${fn}`
    : fn.length === 1 || fn.startsWith('\\') ? fn
    : `\\operatorname{${fn}}`;
  return `${name}\\left(${args.join(', ')}\\right)`;
}

/** The condition of a case, as \le, \ge or friends. */
function renderNodeCond(node: Node): string {
  if (node.k !== 'cond') return renderNode(node);
  const cond = node;
  const REL: Record<string, string> = {
    le: '\\le',
    ge: '\\ge',
    lt: '<',
    gt: '>',
    '=': '=',
    approx: '\\approx',
  };
  return `${renderNode(cond.lhs)} ${REL[cond.relation] ?? cond.relation} ${renderNode(cond.rhs)}`;
}

function renderSymbol(name: string): string {
  // the name is already LaTeX, but the label and the subscript are folded in
  const supIndex = name.indexOf('^');
  const subIndex = name.indexOf('_');
  let base = name;
  let sub = '';
  let sup = '';
  if (subIndex >= 0 && (supIndex < 0 || subIndex < supIndex)) {
    base = name.slice(0, subIndex);
    const rest = name.slice(subIndex + 1);
    if (supIndex > subIndex) {
      sub = rest.slice(0, supIndex - subIndex - 1);
      sup = rest.slice(supIndex - subIndex);
    } else {
      sub = rest;
    }
  } else if (supIndex >= 0) {
    base = name.slice(0, supIndex);
    sup = name.slice(supIndex);
  }
  let out = base;
  if (sub) out += sub.length === 1 ? `_${sub}` : `_{${sub}}`;
  if (sup) out += sup.length === 1 ? `^${sup}` : `^{${sup}}`;
  return out;
}

function renderOp(node: Extract<Node, { k: 'op' }>): string {
  const a = node.args.map(renderNode);
  switch (node.op) {
    case 'add':
      return `${operand(node.args[0])} + ${operand(node.args[1])}`;
    case 'sub':
      return `${operand(node.args[0])} - ${operand(node.args[1])}`;
    case 'neg':
      return `-${operand(node.args[0])}`;
    case 'mul': {
      // a space between two numeric literals re-lexes as one number:
      // `2 2` is 22, so digits need the middle dot
      const a = operand(node.args[0]);
      const b = operand(node.args[1]);
      if (/[0-9]$/.test(a) && /^[0-9]/.test(b)) return `${a} \\cdot ${b}`;
      return `${a} ${b}`;
    }
    case 'div':
      return `\\frac{${a[0]}}{${a[1]}}`;
    case 'pow':
      return `${base(node.args[0])}^{${a[1]}}`;
    case 'inv':
      return `${base(node.args[0])}^{-1}`;
    case 'invT':
      return `${base(node.args[0])}^{-\\top}`;
    case 'T':
      return `${base(node.args[0])}^\\top`;
    case 'dagger':
      return `${base(node.args[0])}^\\dagger`;
    case 'conj':
      return `\\overline{${a[0]}}`;
    case 'tr':
      return `\\operatorname{tr}\\left(${a[0]}\\right)`;
    case 'det':
      return `\\det\\left(${a[0]}\\right)`;
    case 'adj':
      return `\\operatorname{adj}\\left(${a[0]}\\right)`;
    case 'kron':
      return `${a[0]} \\otimes ${a[1]}`;
    case 'cross':
      return `${operand(node.args[0])} \\times ${operand(node.args[1])}`;
    case 'dot':
      return `${operand(node.args[0])} \\cdot ${operand(node.args[1])}`;
    case 'had':
      return `${a[0]} \\odot ${a[1]}`;
    case 'inner':
      return `\\left\\langle ${a[0]}, ${a[1]} \\right\\rangle`;
    case 'norm2':
      return `\\left\\|${a[0]}\\right\\|^{2}`;
    case 'frob':
      return `\\left\\|${a[0]}\\right\\|_{F}^{2}`;
    case 'norm':
      return `\\left\\|${a[0]}\\right\\|`;
    case 'normF':
      return `\\left\\|${a[0]}\\right\\|_{F}`;
    case 'vec':
      return `\\operatorname{vec}\\left(${a[0]}\\right)`;
    case 'diag':
      return `\\operatorname{diag}\\left(${a[0]}\\right)`;
    case 'abs':
      return `\\left|${a[0]}\\right|`;
    case 'sqrtm':
      return `\\sqrt{${a[0]}}`;
    default:
      return '';
  }
}

/**
 * An operand of a sum, a difference or a product.
 *
 * A compound operand needs to be marked, because a sum inside a product
 * without a mark means something else: `I - K C \bar\Sigma` is not
 * `(I - K C) \bar\Sigma`. The mark has to be parentheses, and not braces:
 * braces group for the parser but draw nothing, so a row written back with
 * them reads, in a paper, as the wrong formula.
 */
function operand(node: Node | undefined): string {
  if (!node) return '';
  const text = renderNode(node);
  if (node.k === 'op' && (node.op === 'add' || node.op === 'sub' || node.op === 'neg')) {
    return `\\left(${text}\\right)`;
  }
  if (node.k === 'op' && (node.op === 'mul' || node.op === 'dot')) return `{${text}}`;
  return text;
}

/**
 * The base of a power, an inverse or a transpose.
 *
 * `{A B}^\top` groups for the parser and draws as `A B^\top`, which is a
 * different formula. A base that is not a single thing is written in
 * parentheses, so what is drawn is what was checked.
 */
function base(node: Node | undefined): string {
  if (!node) return '';
  const text = renderNode(node);
  if (node.k === 'op' && ['add', 'sub', 'neg', 'mul', 'dot', 'cross', 'kron', 'had'].includes(node.op)) {
    return `\\left(${text}\\right)`;
  }
  return `{${text}}`;
}

/** A short, human readable name of a symbol. */
export function shortName(name: string): string {
  return toDisplay(name);
}
