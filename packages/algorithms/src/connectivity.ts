import { GraphBuilder, vertexId, type Graph } from '@graph-sdk/core';
import { maxFlowDinic } from './algorithms.js';

const inside = (index: number) => vertexId(`i${index}`);
const outside = (index: number) => vertexId(`o${index}`);

type Pair = readonly [number, number];

/** Arcs by vertex index; an undirected edge gives two, self-loops are dropped. */
function arcsOf(graph: Graph): readonly Pair[] {
  return graph
    .edges()
    .map(({ source, target }): Pair => [graph.indexOf(source), graph.indexOf(target)])
    .flatMap(([from, to]): readonly Pair[] =>
      graph.directed
        ? [[from, to]]
        : [
            [from, to],
            [to, from],
          ],
    )
    .filter(([from, to]) => from !== to);
}

/** Every vertex split into `in → out` (capacity 1); each arc `u → v` becomes `out(u) → in(v)`. */
function splitGraph(graph: Graph): Graph {
  const builder = new GraphBuilder({ directed: true });

  const indices = Array.from({ length: graph.vertexCount }, (_, at) => at);

  for (const index of indices) {
    builder.addVertex(inside(index)).addVertex(outside(index));
    builder.addEdge(inside(index), outside(index), 1);
  }

  for (const [from, to] of arcsOf(graph)) {
    builder.addEdge(outside(from), inside(to), graph.vertexCount);
  }

  return builder.build();
}

/** Ordered (or, undirected, unordered) pairs of distinct, non-adjacent vertices. */
function nonAdjacentPairs(graph: Graph): readonly Pair[] {
  const indices = Array.from({ length: graph.vertexCount }, (_, index) => index);

  return indices
    .flatMap((from) => indices.map((to) => [from, to] as const))
    .filter(([from, to]) => (graph.directed ? from !== to : from < to))
    .filter(([from, to]) => !graph.hasEdge(graph.vertexAt(from), graph.vertexAt(to)));
}

/**
 * Vertex connectivity κ(G): the fewest vertices whose removal disconnects the graph (strongly,
 * when directed). `n − 1` for a complete graph, `0` for fewer than two vertices or a graph
 * that is already disconnected. Max-flow on the split graph for every non-adjacent pair,
 * $O(V^2 \cdot V^2 E)$ worst case.
 */
export function vertexConnectivity(graph: Graph): number {
  const split = splitGraph(graph);
  const flows = nonAdjacentPairs(graph).map(([from, to]) =>
    maxFlowDinic(split, outside(from), inside(to)),
  );

  return Math.min(Math.max(graph.vertexCount - 1, 0), ...flows);
}

/** Whether the graph has more than `k` vertices and stays connected after removing any `k − 1`. */
export function isKVertexConnected(graph: Graph, k: number): boolean {
  return graph.vertexCount > k && vertexConnectivity(graph) >= k;
}
