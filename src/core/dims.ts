import { childrenOf, type Node } from './ir.ts';
import { fixedSize, isWhole, sizeNames, type TypeContext } from './types.ts';

/**
 * The dimension variables a step uses.
 *
 * Kept in its own module so that the verdict engine and the repair engine
 * agree on them.
 */
export function collectDimVarsFor(
  ctx: TypeContext,
  lhs: Node | undefined,
  rhs: Node | undefined,
  defs: Map<string, Node>,
): string[] {
  const names = new Set<string>();
  const collect = (node: Node | undefined): void => {
    if (!node) return;
    if (node.k === 'sym') names.add(node.name);
    for (const child of childrenOf(node)) collect(child);
  };
  collect(lhs);
  collect(rhs);
  for (const name of [...names]) {
    const def = defs.get(name);
    if (def) collect(def);
  }

  const roots = new Set<string>();
  for (const name of names) {
    if (defs.has(name)) continue;
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (info.ty.t === 'mat') {
      for (const d of [info.ty.r, info.ty.c]) {
        if (
          typeof d !== 'number' &&
          ctx.pinned[ctx.dims.find(d.v)] === undefined &&
          fixedSize(ctx, ctx.dims.find(d.v)) === undefined
        ) {
          // the size n+m of a block matrix is not a size of its own
          for (const part of sizeNames(ctx.dims.find(d.v))) {
            const root = ctx.dims.find(part);
            if (ctx.pinned[root] === undefined && fixedSize(ctx, root) === undefined) roots.add(root);
          }
        }
      }
      continue;
    }
    // a bare size symbol is a dimension variable too: a step that only
    // mentions n as a sum bound is an n-sized question
    if (info.ty.t === 'scalar' && (isWhole(ctx, name) || info.props.some((p) => p === 'size'))) {
      const root = ctx.dims.find(name);
      if (ctx.pinned[root] === undefined && fixedSize(ctx, root) === undefined) roots.add(root);
    }
  }

  // An internal dimension, the one the identity matrix or a product brings
  // with it, can end up as the root of a declared one. The name a person
  // wrote is the one that is reported.
  const named = new Map<string, string>();
  for (const declared of ctx.dimVars) {
    const root = ctx.dims.find(declared);
    if (!named.has(root)) named.set(root, declared);
  }

  const out: string[] = [];
  for (const declared of ctx.dimVars) {
    const root = ctx.dims.find(declared);
    if (roots.has(root) && !out.includes(declared)) out.push(declared);
  }
  for (const root of roots) {
    const name = named.get(root) ?? root;
    if (!out.includes(name) && !name.startsWith('#')) out.push(name);
  }
  return out;
}

/** Does the row use a size as a number, and not only as the end of a sum? */
export function countsWithSize(ctx: TypeContext, nodes: Node[], defs: Map<string, Node>): boolean {
  const seen = new Set<string>();
  const visit = (node: Node): boolean => {
    if (node.k === 'sym') {
      if (isWhole(ctx, node.name)) return true;
      const def = defs.get(node.name);
      if (!def || seen.has(node.name)) return false;
      seen.add(node.name);
      return visit(def);
    }
    return node.k === 'bigop' ? visit(node.body) : childrenOf(node).some(visit);
  };
  return nodes.some(visit);
}
