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
