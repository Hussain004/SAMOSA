/**
 * The true friends: every declared structure gets its defining identity.
 * Each must come back ok, or at worst a question mark while a structure
 * parser is still missing, never a false cross.
 */
export const TRUE_FRIENDS: Array<{ name: string; src: string; decls?: string; holds?: boolean; pending?: string }> = [
  { name: 'the transpose of an orthogonal matrix is orthogonal', src: String.raw`Q^\top Q = I`, decls: 'Q: orth n×n', holds: true },
  { name: 'the determinant of an orthogonal matrix squares to one', src: String.raw`\det(Q)^2 = 1`, decls: 'Q: orth n×n', holds: true },
  { name: 'a unit column squares to one', src: String.raw`u^\top u = 1`, decls: 'u: unit n', holds: true },
  { name: 'an idempotent matrix squares to itself', src: String.raw`P^2 = P`, decls: 'P: idem n×n', holds: true },
  { name: 'a skew matrix is the negative of its transpose', src: String.raw`S^\top = -S`, decls: 'S: skew n×n', holds: true },
  { name: 'a quadratic form of a skew matrix vanishes', src: String.raw`x^\top S x = 0`, decls: 'S: skew n×n; x: n', holds: true },
  { name: 'a stochastic matrix fixes the ones vector', src: String.raw`M e = e`, decls: 'M: stoch n×n; e: ones n', holds: true },
  { name: 'the Frobenius norm survives a transpose of a triangular matrix', src: String.raw`\|U\|_F^2 = \|U^\top\|_F^2`, decls: 'U: triu n×n', holds: true },
  { name: 'the trace of a triangular matrix survives a transpose', src: String.raw`\operatorname{tr}(L) = \operatorname{tr}(L^\top)`, decls: 'L: tril n×n', holds: true },
  { name: 'the square root of a square is the number, for a positive one', src: String.raw`\sqrt{x^2} = x`, decls: 'x: pos', holds: true },
  { name: 'the log of a product splits, for positive ones', src: String.raw`\log(x y) = \log x + \log y`, decls: 'x: pos; y: pos', holds: true },
  // the matrix square root, after review 4.2: the half powers read as the
  // root, the root call on a matrix is the root, and a root row is a claim
  { name: 'the matrix square root squares to the matrix', src: String.raw`\Sigma^{1/2} \Sigma^{1/2} = \Sigma`, decls: '\\Sigma: spd n', holds: true },
  { name: 'the square root call on a matrix is the matrix square root', src: String.raw`\sqrt{\Sigma} \sqrt{\Sigma} = \Sigma`, decls: '\\Sigma: spd n', holds: true },
  { name: 'the negative half power whitens', src: String.raw`\Sigma^{-1/2} \Sigma \Sigma^{-1/2} = I`, decls: '\\Sigma: spd n', holds: true },
  // the ones that wait on a structure parser still must never fail; the
  // skip name carries the review section that un-skips them
  {
    name: 'the Schur determinant',
    src: String.raw`\det\begin{pmatrix} A & B \\ C & D \end{pmatrix} = \det(A)\det(D - C A^{-1} B)`,
    decls: 'A: n×n; B: n×m; C: m×n; D: m×m',
    holds: true,
  },
  {
    name: 'the two by two block inverse',
    src: String.raw`\begin{pmatrix} A & B \\ C & D \end{pmatrix}^{-1} = \begin{pmatrix} A^{-1} + A^{-1} B (D - C A^{-1} B)^{-1} C A^{-1} & -A^{-1} B (D - C A^{-1} B)^{-1} \\ -(D - C A^{-1} B)^{-1} C A^{-1} & (D - C A^{-1} B)^{-1} \end{pmatrix}`,
    decls: 'A: n×n; B: n×m; C: m×n; D: m×m',
    holds: true,
  },
  // the block matrix, after review 4.3: blocks type as the sum of their
  // cells, a scalar cell is 1 by 1, and det reads the environment that
  // follows it as its operand
  { name: 'a horizontal block times a vertical one splits', src: String.raw`\begin{bmatrix} A & B \end{bmatrix}\begin{bmatrix} C \\ D \end{bmatrix} = AC + BD`, decls: 'A, B, C, D: n×n', holds: true },
  { name: 'the determinant reads a following environment', src: String.raw`\det\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix} = -2`, holds: true },
  { name: 'numbers alone multiply inside blocks', src: String.raw`\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}\begin{bmatrix} 1 \\ 1 \end{bmatrix} = \begin{bmatrix} 3 \\ 7 \end{bmatrix}`, holds: true },
  // roots and rational powers, after review 5 round 2: \sqrt[k] is the
  // power 1/k, a fraction in a superscript is a power and never a new name,
  // and a negative whole power is the inverse of the power
  { name: 'a cube root of eight', src: String.raw`\sqrt[3]{8} = 2`, holds: true },
  { name: 'a cube root keeps the sign of a negative number', src: String.raw`\sqrt[3]{-8} = -2`, holds: true },
  { name: 'a cube root of a cube', src: String.raw`\sqrt[3]{x^3} = x`, decls: 'x: scalar', holds: true },
  { name: 'two fractional powers add', src: String.raw`x^{1/3} x^{2/3} = x`, decls: 'x: pos', holds: true },
  { name: 'a negative power is the inverse of the power', src: String.raw`x^{-2} = \frac{1}{x^2}`, decls: 'x: scalar', holds: true },
  { name: 'a negative matrix power is the inverse of the power', src: String.raw`A^{-2} = A^{-1} A^{-1}`, decls: 'A: n×n', holds: true },
  // the cross product, after review 5 round 2: \times between two vectors
  // is the cross product, and it pins their size to 3
  { name: 'the cross product is anticommutative', src: String.raw`a \times b = -(b \times a)`, decls: 'a, b: 3', holds: true },
  { name: 'a cross product is orthogonal to its factor', src: String.raw`a^\top (a \times b) = 0`, decls: 'a, b: n', holds: true },
  { name: 'the triple product expansion', src: String.raw`a \times (b \times c) = b (a^\top c) - c (a^\top b)`, decls: 'a, b, c: 3', holds: true },
  { name: 'a rotation carries a cross product along', src: String.raw`R (a \times b) = (R a) \times (R b)`, decls: 'R: rot 3; a, b: 3', holds: true },
  // a declared value before a parenthesis is a factor, not a function
  { name: 'distributivity, written with a space', src: String.raw`A (B + C) = A B + A C`, decls: 'A, B, C: n×n', holds: true },
  // the Gaussians, after review 5 round 2: a zero mean is zero, and the
  // variance of any polynomial is E[g g^T] - E[g] E[g]^T
  { name: 'the second moment of a centred Gaussian', src: String.raw`\mathbb{E}[x x^\top] = \Sigma`, decls: 'x ~ N(0, \\Sigma); \\Sigma: spd n', holds: true },
  { name: 'the variance of an affine map', src: String.raw`\operatorname{Var}(A x) = A \operatorname{Var}(x) A^\top`, decls: 'x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n; A: m×n', holds: true },
  {
    name: 'the variance of a sum of independent Gaussians',
    src: String.raw`\operatorname{Var}(x + y) = \operatorname{Var}(x) + \operatorname{Var}(y)`,
    decls: 'x ~ N(\\mu, \\Sigma); y ~ N(\\nu, \\Lambda); \\mu, \\nu: n; \\Sigma, \\Lambda: spd n',
    holds: true,
  },
  { name: 'the spectral norm of a transpose is the spectral norm', src: String.raw`\|A^\top\| = \|A\|`, decls: 'A: n×n', holds: true },
  { name: 'the Frobenius norm of a transpose is the Frobenius norm', src: String.raw`\|A^\top\|_F = \|A\|_F`, decls: 'A: n×n', holds: true },
];
