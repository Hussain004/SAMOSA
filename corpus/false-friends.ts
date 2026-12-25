/**
 * The false friends: the mistakes people actually write.
 *
 * None of these may ever come back ok. This is the single source of the
 * list: the structures test holds the engine to it, and the ledger the
 * landing page shows is generated from it (scripts/gen-ledger.ts).
 * Where the surface syntax of an operator is still missing the step is
 * unchecked, which is honest, never a checkmark.
 */
export interface FalseFriend {
  name: string;
  src: string;
  decls?: string;
  /** true when the step is caught with a wrong or a shape error today */
  caught?: boolean;
  /** the handle to credit, when a trap was contributed by someone */
  handle?: string;
}

export const FALSE_FRIENDS: Array<FalseFriend> = [
  { name: 'the determinant of an orthogonal matrix is not one', src: String.raw`\det(Q) = 1`, decls: 'Q: orth n×n', caught: true },
  { name: 'two orthogonal matrices do not commute', src: String.raw`Q_1 Q_2 = Q_2 Q_1`, decls: 'Q_1, Q_2: orth n×n', caught: true },
  { name: 'the absolute value is not the identity', src: String.raw`|x| = x`, decls: 'x: scalar', caught: true },
  { name: 'the absolute value does not split a sum', src: String.raw`|a + b| = |a| + |b|`, decls: 'a: scalar; b: scalar', caught: true },
  { name: 'the square root of a square is not the number', src: String.raw`\sqrt{x^2} = x`, decls: 'x: scalar', caught: true },
  { name: 'the square root of a square is not the negative, for a positive one', src: String.raw`\sqrt{x^2} = -x`, decls: 'x: pos', caught: true },
  { name: 'the inverse of a sum is not the sum of the inverses', src: String.raw`(A + B)^{-1} = A^{-1} + B^{-1}`, decls: 'A, B: n×n', caught: true },
  { name: 'the trace of a product is not the product of the traces', src: String.raw`\operatorname{tr}(A B) = \operatorname{tr}(A)\operatorname{tr}(B)`, decls: 'A, B: n×n', caught: true },
  { name: 'the determinant of a sum is not the sum of the determinants', src: String.raw`\det(A + B) = \det(A) + \det(B)`, decls: 'A, B: n×n', caught: true },
  { name: 'the exponential does not split a sum of matrices', src: String.raw`e^{A + B} = e^A e^B`, decls: 'A, B: n×n', caught: true },
  { name: 'the inverse of a product is not the product of the inverses', src: String.raw`(A B)^{-1} = A^{-1} B^{-1}`, decls: 'A, B: n×n', caught: true },
  { name: 'the transpose of a product is not the product of the transposes', src: String.raw`(A B)^\top = A^\top B^\top`, decls: 'A, B: n×n', caught: true },
  { name: 'the inverse of the transpose is not the inverse', src: String.raw`(A^\top)^{-1} = A^{-1}`, decls: 'A: n×n', caught: true },
  { name: 'a square is not twice the matrix', src: String.raw`A^2 = 2 A`, decls: 'A: n×n', caught: true },
  { name: 'subtraction does not commute', src: String.raw`A - B = B - A`, decls: 'A, B: n×n', caught: true },
  { name: 'a quotient is not the product', src: String.raw`A / B = A B`, decls: 'A, B: n×n', caught: true },
  { name: 'the squared norm does not split a sum', src: String.raw`\|u + v\|^2 = \|u\|^2 + \|v\|^2`, decls: 'u, v: n', caught: true },
  { name: 'the unsquared norm does not split a sum', src: String.raw`\|u + v\| = \|u\| + \|v\|`, decls: 'u, v: n', caught: true },
  { name: 'an inner product is not the product of the norms', src: String.raw`\langle u, v \rangle = \|u\| \|v\|`, decls: 'u, v: n' },
  { name: 'a squared inner product is not the product of the squared norms', src: String.raw`\langle u, v \rangle^2 = \|u\|^2 \|v\|^2`, decls: 'u, v: n', caught: true },
  { name: 'the Frobenius norm does not split a sum', src: String.raw`\|A + B\|_F^2 = \|A\|_F^2 + \|B\|_F^2`, decls: 'A, B: n×n', caught: true },
  { name: 'a Kronecker product does not commute', src: String.raw`A \otimes B = B \otimes A`, decls: 'A, B: n×n', caught: true },
  { name: 'an element wise product is not a matrix product', src: String.raw`A \odot B = A B`, decls: 'A, B: n×n', caught: true },
  { name: 'a lower triangular matrix is not symmetric', src: String.raw`L^\top = L`, decls: 'L: tril n×n', caught: true },
  { name: 'a triangular matrix does not commute with its transpose', src: String.raw`U^\top U = U U^\top`, decls: 'U: triu n×n', caught: true },
  { name: 'the log of a square is not twice the log, for a scalar', src: String.raw`\log(x^2) = 2 \log x`, decls: 'x: scalar' },
  { name: 'the exponential does not split a sum of scalars', src: String.raw`e^{a + b} = e^a + e^b`, decls: 'a: scalar; b: scalar', caught: true },
  { name: 'a cube root is not a square root', src: String.raw`\sqrt[3]{8} = 3`, caught: true },
  { name: 'two fractional powers do not multiply their exponents', src: String.raw`x^{1/3} x^{2/3} = x^{2/9}`, decls: 'x: pos', caught: true },
  { name: 'the variance of an affine map is not taken on the other side', src: String.raw`\operatorname{Var}(A x) = A^\top \operatorname{Var}(x) A`, decls: 'x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n; A: n×n', caught: true },
  { name: 'the second moment of a Gaussian with a mean is not its covariance', src: String.raw`\mathbb{E}[x x^\top] = \Sigma`, decls: 'x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n', caught: true },
  { name: 'a product over an index is not the sum', src: String.raw`\prod_{i=1}^{n} x_i = \sum_{i=1}^{n} x_i`, decls: 'x: n', caught: true },
  { name: 'a product of equal factors is a power, not a multiple', src: String.raw`\prod_{i=1}^{3} a = 3 a`, decls: 'a: scalar', caught: true },
  { name: 'the cross product does not commute', src: String.raw`a \times b = b \times a`, decls: 'a, b: 3', caught: true },
  { name: 'the cross product is not associative', src: String.raw`a \times (b \times c) = (a \times b) \times c`, decls: 'a, b, c: 3', caught: true },
  { name: 'a reflection flips a cross product', src: String.raw`Q (a \times b) = (Q a) \times (Q b)`, decls: 'Q: orth 3; a, b: 3', caught: true },
  // a matrix power other than a half is not read: a question, never a guess
  { name: 'a cube root of a matrix is not read', src: String.raw`\Sigma^{1/3} = \Sigma`, decls: '\\Sigma: spd n' },
  { name: 'the matrix square root is not the identity', src: String.raw`\Sigma^{1/2} = I`, decls: '\\Sigma: spd n', caught: true },
  { name: 'a square of a Gaussian is not its mean', src: String.raw`E[x^2] = E[x]`, decls: 'x ~ N(\\mu, 1); \\mu: scalar', caught: true },
  { name: 'the adjugate of a product is not the product of the adjugates', src: String.raw`\operatorname{adj}(A B) = \operatorname{adj}(A)\operatorname{adj}(B)`, decls: 'A, B: n×n' },
  { name: 'the vectorisation does not survive a transpose', src: String.raw`\operatorname{vec}(A^\top) = \operatorname{vec}(A)`, decls: 'A: n×n' },
  { name: 'a unitary matrix is not unitary without the conjugation', src: String.raw`U^\top U = I`, decls: 'U: unitary n×n', caught: true },
  { name: 'the conjugate of a complex number is not the number', src: String.raw`\operatorname{conj}(x) = x`, decls: 'x: complex', caught: true },
  { name: 'conj(x)^2 = x^2 for complex x', src: String.raw`\operatorname{conj}(x)^2 = x^2`, decls: 'x: complex', caught: true },
  {
    name: 'block rows do not commute',
    src: String.raw`\begin{pmatrix} A & B \end{pmatrix} = \begin{pmatrix} B & A \end{pmatrix}`,
    decls: 'A, B: n×n',
  },
  { name: 'the log is not linear in its argument', src: String.raw`\log 6 = 3 \log 2`, caught: true },
  { name: 'the exponential is not linear in its argument', src: String.raw`\exp[2 x] = 2 \exp[x]`, decls: 'x: scalar', caught: true },
  { name: 'the determinant does not pull a scalar out once', src: String.raw`\det[2 A] = 2 \det[A]`, decls: 'A: n×n', caught: true },
  { name: 'the log of a product is not a product with the log', src: String.raw`\log|x y| = |x| \log|y|`, decls: 'x, y: scalar', caught: true },
  { name: 'the squared spectral norm is not the squared Frobenius norm', src: String.raw`\|A\|_2^2 = \|A\|_F^2`, decls: 'A: m×n', caught: true },
  { name: 'a norm with an index is not the Euclidean one', src: String.raw`\|x\|_1^2 = x^\top x`, decls: 'x: n', caught: true },
  { name: 'the determinant of a scaled matrix, in bars', src: String.raw`|2 A| = 2 |A|`, decls: 'A: n×n', caught: true },
  { name: 'the Hadamard product written as a circle is not the matrix product', src: String.raw`A \circ B = A B`, decls: 'A, B: n×n', caught: true },
  { name: 'the off diagonal block of a triangular inverse has a sign', src: String.raw`\begin{pmatrix} A & B \\ 0 & D \end{pmatrix}^{-1} = \begin{pmatrix} A^{-1} & A^{-1} B D^{-1} \\ 0 & D^{-1} \end{pmatrix}`, decls: 'A: n×n; D: m×m; B: n×m', caught: true },
  { name: 'the sum of a family is not three times one member', src: String.raw`\sum_{i=1}^{3} x_i = 3 x_i`, caught: true },
  { name: 'the sum of the products is not the product of the sums, over three', src: String.raw`\sum_{i=1}^{3} a_i b_i = \frac{1}{3} \sum_{i=1}^{3} a_i \sum_{i=1}^{3} b_i`, caught: true },
  { name: 'the powers under a sum are different powers', src: String.raw`\sum_{i=1}^{3} x^i = 3 x^i`, decls: 'x: scalar', caught: true },
  { name: 'a formula for the sum of squares that is right at n = 2, 3 and 4', src: String.raw`\sum_{i=1}^{n} i^2 = \frac{7 n^2 - 17 n + 16}{2}`, caught: true },
  { name: 'the power of a sum is not the sum of the powers', src: String.raw`(x + y)^n = x^n + y^n`, decls: 'x, y: scalar', caught: true },
  { name: 'a square root of a square keeps no sign, the fourth symbol included', src: String.raw`a + b + c + \sqrt{x^2} = a + b + c + x`, decls: 'a, b, c, x: scalar', caught: true },
];
