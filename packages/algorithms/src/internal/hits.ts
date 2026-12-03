import type { Csr } from '@graph-sdk/core';
import { distance } from './rank.js';

export interface HitsKernelOptions {
  readonly maxIterations: number;
  readonly tolerance: number;
}

export interface HitsVectors {
  readonly hubs: Float64Array;
  readonly authorities: Float64Array;
}

/** Each vertex collects the hub scores of the vertices pointing at it. */
function authoritiesOf(csr: Csr, hubs: Float64Array): Float64Array {
  const next = new Float64Array(hubs.length);

  for (let vertex = 0; vertex < hubs.length; vertex++) {
    for (let slot = csr.offsets[vertex]!; slot < csr.offsets[vertex + 1]!; slot++) {
      next[csr.targets[slot]!]! += hubs[vertex]!;
    }
  }

  return next;
}

/** Each vertex collects the authority scores of the vertices it points at. */
function hubsOf(csr: Csr, authorities: Float64Array): Float64Array {
  return authorities.map((_, vertex) => {
    let total = 0;

    for (let slot = csr.offsets[vertex]!; slot < csr.offsets[vertex + 1]!; slot++) {
      total += authorities[csr.targets[slot]!]!;
    }

    return total;
  });
}

const normalized = (scores: Float64Array): Float64Array => {
  const total = scores.reduce((sum, score) => sum + score, 0);

  return scores.map((score) => score / total);
};

/**
 * Kleinberg's HITS by power iteration; both vectors sum to 1. Without any edge every vertex is
 * equally good, so the scores are uniform. Authorities are recomputed from the final hubs.
 */
export function hitsKernel(csr: Csr, count: number, options: HitsKernelOptions): HitsVectors {
  const uniform = new Float64Array(count).fill(1 / count);

  if (csr.targets.length === 0) {
    return { hubs: uniform, authorities: uniform };
  }

  let hubs: Float64Array = uniform;

  for (let iteration = 0; iteration < options.maxIterations; iteration++) {
    const authorities = normalized(authoritiesOf(csr, hubs));
    const next = normalized(hubsOf(csr, authorities));
    const converged = distance(hubs, next) < options.tolerance;

    hubs = next;

    if (converged) {
      break;
    }
  }

  return { hubs, authorities: normalized(authoritiesOf(csr, hubs)) };
}
