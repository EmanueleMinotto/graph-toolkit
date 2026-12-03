import { GraphError, type AbortOptions, type Graph, type VertexId } from '@graph-sdk/core';
import { costMatrix, heldKarp, isComplete, tourCost } from './internal/tsp.js';
import { nearestNeighbour, twoOpt } from './internal/two-opt.js';

/** A closed tour: `vertices` in visiting order, starting at the first vertex, start not repeated. */
export interface TspTour {
  readonly vertices: readonly VertexId[];
  readonly cost: number;
}

const MINIMUM_SIZE = 3;
const MAXIMUM_EXACT_SIZE = 18;

const tourOf = (graph: Graph, order: readonly number[], cost: number): TspTour => ({
  vertices: order.map((index) => graph.vertexAt(index)),
  cost,
});

/**
 * Cheapest closed tour through every vertex, or `undefined` when there is none (Held–Karp,
 * $O(2^V \cdot V^2)$). Works on directed and undirected graphs with any weights; missing edges
 * cannot be used, parallel edges count by their cheapest. Needs 3 to 18 vertices, otherwise
 * `undefined` below and {@link GraphError} above; accepts `{ signal }` to cancel.
 */
export function travelingSalesman(graph: Graph, options: AbortOptions = {}): TspTour | undefined {
  if (graph.vertexCount > MAXIMUM_EXACT_SIZE) {
    throw new GraphError(
      `travelingSalesman handles at most ${MAXIMUM_EXACT_SIZE} vertices, got ${graph.vertexCount}`,
    );
  }

  if (graph.vertexCount < MINIMUM_SIZE) {
    return undefined;
  }

  const found = heldKarp(costMatrix(graph), graph.vertexCount, options.signal);

  return found === undefined ? undefined : tourOf(graph, found.order, found.cost);
}

/**
 * Good, not optimal, tour of any size: nearest neighbour then 2-opt, deterministic. Needs an
 * undirected complete graph (an edge between every pair), otherwise throws {@link GraphError};
 * `undefined` below 3 vertices. $O(V^2)$ per 2-opt pass.
 */
export function approximateTravelingSalesman(graph: Graph): TspTour | undefined {
  if (graph.directed) {
    throw new GraphError('approximateTravelingSalesman requires an undirected graph');
  }

  const count = graph.vertexCount;

  if (count < MINIMUM_SIZE) {
    return undefined;
  }

  const cost = costMatrix(graph);

  if (!isComplete(cost, count)) {
    throw new GraphError('approximateTravelingSalesman requires a complete graph');
  }

  const order = twoOpt(cost, nearestNeighbour(cost, count));

  return tourOf(graph, order, tourCost(cost, count, order));
}
