import {
  GraphBuilder,
  GraphError,
  type AbortOptions,
  type Graph,
  type VertexId,
} from '@graph-sdk/core';
import { maximumClique } from './cliques.js';

function complementOf(graph: Graph): Graph {
  const builder = new GraphBuilder({ directed: false });
  const vertices = graph.vertices();
  const pairs = vertices.flatMap((first, row) =>
    vertices.slice(row + 1).map((second) => [first, second] as const),
  );

  for (const id of vertices) {
    builder.addVertex(id);
  }

  const missing = pairs.filter(([a, b]) => !graph.hasEdge(a, b));

  for (const [first, second] of missing) {
    builder.addEdge(first, second);
  }

  return builder.build();
}

/**
 * A largest set of pairwise non-adjacent vertices (a maximum clique of the complement, so
 * exponential time); empty for the empty graph. Undirected graphs only; accepts `{ signal }`.
 */
export function maximumIndependentSet(
  graph: Graph,
  options: AbortOptions = {},
): readonly VertexId[] {
  if (graph.directed) {
    throw new GraphError('maximumIndependentSet requires an undirected graph');
  }

  return maximumClique(complementOf(graph), options);
}

/** Size of {@link maximumIndependentSet}, written α(G). */
export function independenceNumber(graph: Graph, options: AbortOptions = {}): number {
  return maximumIndependentSet(graph, options).length;
}
