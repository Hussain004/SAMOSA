import { describe, expect, it } from 'vitest';
import { check } from '../src/core/verdict/index.ts';
import { IDENTITIES } from '../corpus/cookbook/identities.ts';
import { TRUE_FRIENDS } from '../corpus/true-friends.ts';

/**
 * The seed sweep over what is true: no seed may turn an identity into a cross.
 *
 * The seeds are split over three test files, because vitest runs the files in
 * parallel and this is the slowest check of the suite.
 */
export function seedSweep(from: number, to: number): void {
  const sweep = (items: Array<{ name: string; source: string; decls?: string }>): string[] => {
    const flips: string[] = [];
    for (let seed = from; seed < to; seed++) {
      for (const item of items) {
        for (const step of check(item.source, { decls: item.decls, seed }).steps) {
          if (step.verdict === 'wrong' || step.verdict === 'shape') {
            flips.push(`${item.name} seed ${seed} row ${step.row}: ${step.message}`);
          }
        }
      }
    }
    return flips;
  };

  describe(`the seed sweep, seeds ${from} to ${to - 1}`, () => {
    it('a cookbook identity never fails', () => {
      expect(sweep(IDENTITIES)).toEqual([]);
    });

    it('a true friend never fails', () => {
      expect(sweep(TRUE_FRIENDS.filter((f) => f.holds).map((f) => ({ ...f, source: f.src })))).toEqual([]);
    });
  });
}
