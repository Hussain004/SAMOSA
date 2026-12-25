import { describe, expect, it } from 'vitest';
import { check } from '../src/core/index.ts';

/**
 * What the parser makes of notation people really write.
 *
 * A construct that is read as something else is the worst kind of bug: the
 * identities of the thing it was mistaken for come back as checkmarks. So
 * every reading here is held from both sides, a true claim that has to hold
 * and a false one that may never hold.
 */
type Claim = [source: string, decls?: string];
const R = String.raw;

export const last = (source: string, decls?: string) => check(source, { decls }).steps.at(-1)!;
const holds = (claims: Claim[]) =>
  it.each(claims)('holds: %s', (source, decls) => {
    const step = last(source, decls);
    expect(`${step.verdict}: ${step.message}`).toMatch(/^ok/);
  });
const neverHolds = (claims: Claim[]) =>
  it.each(claims)('never holds: %s', (source, decls) => {
    expect(last(source, decls).verdict).not.toMatch(/ok|defined/);
  });
const isChip = (source: string, decls: string, text: RegExp) =>
  it(`leaves a chip: ${source}`, () => {
    expect(check(source, { decls }).chips.map((c) => c.message).join('\n')).toMatch(text);
  });

describe('a function is never a variable of that name', () => {
  holds([
    [R`\sin^2 x + \cos^2 x = 1`, 'x: scalar'],
    [R`\sin^2(x) + \cos^2(x) = 1`, 'x: scalar'],
    [R`\log 6 = \log 2 + \log 3`],
    [R`\exp 0 = 1`],
    [R`\log|x y| = \log|x| + \log|y|`, 'x, y: scalar'],
    [R`\log x y = \log x + \log y`, 'x: pos; y: pos'],
    [R`\log_2 8 = 3`],
    [R`\operatorname{tr}[A B] = \operatorname{tr}[B A]`, 'A, B: n×n'],
    [R`\operatorname{tr} A B = \operatorname{tr} B A`, 'A, B: n×n'],
    [R`\exp[x + y] = \exp[x] \exp[y]`, 'x, y: scalar'],
    [R`\sin 2x = 2 \sin x \cos x`, 'x: scalar'],
    [R`\lambda (A + B) = \lambda A + \lambda B`, R`\lambda: scalar; A, B: n×n`],
    [R`\sigma (a + b) = \sigma a + \sigma b`, R`\sigma, a, b: scalar`],
  ]);
  neverHolds([
    [R`\log 6 = 3 \log 2`],
    [R`\exp 2 = 2 \exp 1`],
    [R`\log|x y| = |x| \log|y|`, 'x, y: scalar'],
    [R`\exp[2 x] = 2 \exp[x]`, 'x: scalar'],
    [R`\det[2 A] = 2 \det[A]`, 'A: n×n'],
    [R`\operatorname{rank} 2 A = 2 \operatorname{rank} A`, 'A: n×n'],
    [R`\sin^{-1} x = 1 / \sin x`, 'x: scalar'],
    [R`\log -x = -\log x`, 'x: scalar'],
  ]);
  isChip(R`\log x y = \log x + \log y`, 'x: pos; y: pos', /argument of \\log is read as the whole product/);
});

describe('a norm keeps its index and its power', () => {
  holds([
    [R`\|x\|^2 = x^\top x`, 'x: n'],
    [R`\|x\|_2^2 = x^\top x`, 'x: n'],
    [R`\|x\|^4 = (x^\top x)^2`, 'x: n'],
    [R`\|2 x\|^3 = 8 \|x\|^3`, 'x: n'],
    [R`\|A\|_F^2 = \operatorname{tr}(A^\top A)`, 'A: m×n'],
    [R`\|2 x\|_1 = 2 \|x\|_1`, 'x: n'],
    [R`\|{-x}\|_\infty = \|x\|_\infty`, 'x: n'],
  ]);
  neverHolds([
    [R`\|x\|^3 = \|x\|`, 'x: n'],
    [R`\|x\|^{-1} = \|x\|`, 'x: n'],
    [R`\|x\|_\Sigma^2 = x^\top x`, R`x: n; \Sigma: spd n`],
    [R`\|x\|_1^2 = x^\top x`, 'x: n'],
    [R`\|x\|_\infty = \|x\|_1`, 'x: n'],
    // the square of the spectral norm is not the sum of the squares
    [R`\|A\|^2 = \operatorname{tr}(A^\top A)`, 'A: m×n'],
    [R`\|A\|_2^2 = \|A\|_F^2`, 'A: m×n'],
  ]);
  isChip(R`\|A\|^2 = \|A\| \|A\|`, 'A: m×n', /read as the spectral norm/);
});

describe('an operator is the one that was written', () => {
  holds([
    [R`5! = 120`],
    [R`A \circ B = B \circ A`, 'A, B: m×n'],
    [R`|A B| = |A| |B|`, 'A, B: n×n'],
    [R`x \cdot y = x^\top y`, 'x, y: n'],
    [R`x \cdot A y = x^\top A y`, 'x: m; y: n; A: m×n'],
    [R`a \cdot b \cdot c = c b a`, 'a, b, c: scalar'],
    [R`A \cdot B \cdot C = A (B C)`, 'A, B, C: n×n'],
    [R`x/(2y) = \frac{x}{2 y}`, 'x, y: scalar'],
  ]);
  neverHolds([
    [R`5! = 5`],
    [R`n! = n`, 'n: scalar'],
    [R`A \oslash B = A \odot B`, 'A, B: m×n'],
    [R`x \ast y = x y`, 'x, y: scalar'],
    [R`A \circ B = A B`, 'A, B: n×n'],
    [R`|A| = A`, 'A: n×n'],
    [R`|2 A| = 2 |A|`, 'A: n×n'],
    // half the papers mean the first by it and half the second
    [R`1/2 x = 1/(2x)`, 'x: scalar'],
    [R`1/2 x = x/2`, 'x: scalar'],
  ]);
  isChip(R`A \circ B = B \circ A`, 'A, B: m×n', /element wise product/);
  isChip(R`|A| = \det A`, 'A: n×n', /read as its determinant/);
  isChip(R`x/2y = x/(2y)`, 'x, y: scalar', /everything after the slash/);
});

describe('a matrix is read with every cell and every bar', () => {
  holds([
    [R`\begin{vmatrix} a & b \\ c & d \end{vmatrix} = a d - b c`, 'a, b, c, d: scalar'],
    [R`\det \begin{pmatrix} a & \\ & b \end{pmatrix} = a b`, 'a, b: scalar'],
    [
      R`\begin{pmatrix} A & 0 \\ 0 & B \end{pmatrix} \begin{pmatrix} C & 0 \\ 0 & D \end{pmatrix} = \begin{pmatrix} A C & 0 \\ 0 & B D \end{pmatrix}`,
      'A, C: n×n; B, D: m×m',
    ],
    [
      R`\begin{pmatrix} A & B \\ 0 & D \end{pmatrix}^{-1} = \begin{pmatrix} A^{-1} & -A^{-1} B D^{-1} \\ 0 & D^{-1} \end{pmatrix}`,
      'A: n×n; D: m×m; B: n×m',
    ],
  ]);
  neverHolds([
    [R`\begin{vmatrix} a & b \\ c & d \end{vmatrix} = \begin{pmatrix} a & b \\ c & d \end{pmatrix}`, 'a, b, c, d: scalar'],
    [R`\det \begin{pmatrix} a & \\ & b \end{pmatrix} = a + b`, 'a, b: scalar'],
    [
      R`\begin{pmatrix} A & B \\ 0 & D \end{pmatrix}^{-1} = \begin{pmatrix} A^{-1} & A^{-1} B D^{-1} \\ 0 & D^{-1} \end{pmatrix}`,
      'A: n×n; D: m×m; B: n×m',
    ],
    [R`x \phantom{y} = x y`, 'x, y: scalar'],
  ]);
  isChip(R`\det \begin{pmatrix} a & \\ & b \end{pmatrix} = a b`, 'a, b: scalar', /empty cell/);
});

describe('the Gaussian density has its constant', () => {
  const decls = R`x, \mu: n; \Sigma: spd n`;
  holds([
    [R`\log \mathcal{N}(x; \mu, \Sigma) - \log \mathcal{N}(\mu; \mu, \Sigma) = -\frac{1}{2} (x - \mu)^\top \Sigma^{-1} (x - \mu)`, decls],
  ]);
  neverHolds([
    [R`\mathcal{N}(x; \mu, \Sigma) = \exp\left(-\frac{1}{2} (x - \mu)^\top \Sigma^{-1} (x - \mu)\right)`, decls],
    [R`1 = \mathcal{U}(x; a, b)`, 'x, a, b: scalar'],
  ]);
});
