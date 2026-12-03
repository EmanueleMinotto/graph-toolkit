import type { Graph, VertexId } from '@graph-sdk/core';
import type { Scores } from './centrality.js';
import { hitsKernel } from './internal/hits.js';
import { rankAt } from './internal/rank.js';

const DEFAULT_ITERATIONS = 100;
const DEFAULT_TOLERANCE = 1e-10;

export interface HitsOptions {
  /** Default 100. */
  readonly maxIterations?: number;
  /** L1 convergence threshold on the hub scores, default 1e-10. */
  readonly tolerance?: number;
}

export interface HitsScores {
  /** Vertices pointing at good authorities; sums to 1. */
  readonly hubs: Scores;
  /** Vertices pointed at by good hubs; sums to 1. */
  readonly authorities: Scores;
}

/**
 * Kleinberg's HITS hub and authority scores. Edge weights are ignored and parallel edges count
 * once each; on an undirected graph both scores coincide. A graph without edges scores uniformly.
 */
export function hits(graph: Graph, options: HitsOptions = {}): HitsScores {
  const { maxIterations = DEFAULT_ITERATIONS, tolerance = DEFAULT_TOLERANCE } = options;
  const { hubs, authorities } = hitsKernel(graph.csr, graph.vertexCount, {
    maxIterations,
    tolerance,
  });
  const scores = (vector: Float64Array): ReadonlyMap<VertexId, number> =>
    new Map(graph.vertices().map((id) => [id, rankAt(vector, graph.indexOf(id))]));

  return { hubs: scores(hubs), authorities: scores(authorities) };
}
