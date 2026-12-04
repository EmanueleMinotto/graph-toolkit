# @graph-sdk/paths

## 0.3.0

### Minor Changes

- 29eba76: Add `{ maxSteps }` and `{ deadline }` to `hamiltonianCycle` and `hamiltonianPath`: synchronous budgets that do not need the event loop, throwing a `GraphError` when exceeded. Document that a timer-based `signal` cannot interrupt a synchronous call.

### Patch Changes

- eea4eed: Speed up `hamiltonianCycle` and `hamiltonianPath`: reject graphs that fail cheap necessary conditions (degrees, connectivity, bipartite balance) and prune branches that strand an unvisited vertex.

## 0.2.0

### Minor Changes

- 66568bc: Add `travelingSalesman` (exact, Held–Karp, up to 18 vertices) and `approximateTravelingSalesman` (nearest neighbour and 2-opt, any size), with the `TspTour` type.

## 0.1.2

### Patch Changes

- Updated dependencies [75e52c5]
  - @graph-sdk/math@0.2.0
  - @graph-sdk/traversal@0.1.1

## 0.1.1

### Patch Changes

- Updated dependencies [384de06]
- Updated dependencies [68b8c01]
  - @graph-sdk/core@0.2.0
  - @graph-sdk/traversal@0.1.1

## 0.1.0

### Minor Changes

- a74da58: First public release of the graph-toolkit packages.
- 1c186c7: New: Petersen, wheel, bipartite, binary-tree, hypercube, G(n, m), Barabási–Albert and Watts–Strogatz generators; bridges, articulation points, biconnected components, k-cores, clustering, diameter/radius/center and transitive closure; min-cut, min-cost flow, blossom matching and Hungarian assignment; Johnson and DAG shortest paths; minimum arborescence and Steiner tree; treewidth upper bound; incidence matrix and spectrum; GML, graph6, sparse6, Pajek and DIMACS formats; radial, spectral and Tutte layouts; lazy BFS/DFS iterators; `AbortSignal` support for exponential searches.

### Patch Changes

- Updated dependencies [a74da58]
- Updated dependencies [1c186c7]
  - @graph-sdk/core@0.1.0
  - @graph-sdk/math@0.1.0
  - @graph-sdk/traversal@0.1.0
