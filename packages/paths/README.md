# @graph-sdk/paths

Shortest paths and cycle detection. Depends on `core`, `math`, `traversal`.

## Usage

```ts
import { GraphBuilder, vertexId } from '@graph-sdk/core';
import { dijkstra, hasCycle } from '@graph-sdk/paths';

const [a, b, c] = [vertexId('a'), vertexId('b'), vertexId('c')];
const graph = new GraphBuilder({ directed: true })
  .addVertex(a)
  .addVertex(b)
  .addVertex(c)
  .addEdge(a, b, 1)
  .addEdge(b, c, 2)
  .build();

const tree = dijkstra(graph, a);
tree.distanceTo(c); // 3
tree.pathTo(c); // [a, b, c]
hasCycle(graph); // false
```

## API

| Function                          | Notes                                                                               | Complexity              |
| --------------------------------- | ----------------------------------------------------------------------------------- | ----------------------- |
| `dijkstra(graph, source)`         | Non-negative weights only (throws `GraphError`).                                    | $O((V + E) \log V)$     |
| `bellmanFord(graph, source)`      | Negative weights; throws `NegativeCycleError`.                                      | $O(V \cdot E)$          |
| `floydWarshall(graph)`            | All pairs → `DistanceMatrix`; throws `NegativeCycleError`.                          | $O(V^3)$ time, $O(V^2)$ |
| `johnson(graph)`                  | All pairs via reweighting + Dijkstra; negative weights OK, better on sparse graphs. | $O(V \cdot E \log V)$   |
| `dagShortestPaths(graph, source)` | Single source on a DAG; negative weights OK.                                        | $O(V + E)$              |
| `hasCycle(graph)`                 | Directed (Kahn) and undirected (union-find); self-loops are cycles.                 | ~$O(V + E)$             |

Unreachable distances are `Infinity`; `pathTo` returns `undefined`. In undirected graphs a negative edge is a negative cycle. ### More

| Function                                       | Notes                                                                                                 | Complexity                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `aStar(g, { source, target, heuristic })`      | Consistent, admissible heuristic; `{ distance, path }` or `undefined`.                                | $O((V + E) \log V)$                 |
| `kShortestPaths(g, { source, target, count })` | Yen; loopless paths, cheapest first.                                                                  | $O(k \cdot V \cdot (V + E) \log V)$ |
| `eulerianTrail(g)`                             | Hierholzer; circuit or open trail, directed or not.                                                   | $O(V + E)$                          |
| `hamiltonianPath(g)`, `hamiltonianCycle(g)`    | Backtracking with pruning (degrees, connectivity, bipartite balance), exponential: keep V small.      | $O(V!)$ worst case                  |
| `travelingSalesman(g, { signal? })`            | Exact Held–Karp, 3 to 18 vertices, directed or not, any weights; `{ vertices, cost }` or `undefined`. | $O(2^V \cdot V^2)$                  |
| `approximateTravelingSalesman(g)`              | Nearest neighbour + 2-opt on an undirected complete graph; deterministic, not optimal.                | $O(V^2)$ per pass                   |

Both Hamiltonian searches accept `{ signal }`, but a timer-based signal (`AbortSignal.timeout`, `setTimeout`) never fires during a synchronous call: it only helps when already aborted or aborted from another thread. For a time or work bound, pass `{ maxSteps }` (search nodes) and/or `{ deadline }` (an absolute `Date.now()` timestamp); the search throws a `GraphError` when exceeded.
