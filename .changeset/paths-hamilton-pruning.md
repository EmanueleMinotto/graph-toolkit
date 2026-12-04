---
'@graph-sdk/paths': patch
---

Speed up `hamiltonianCycle` and `hamiltonianPath`: reject graphs that fail cheap necessary conditions (degrees, connectivity, bipartite balance) and prune branches that strand an unvisited vertex.
