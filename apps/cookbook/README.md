# @graph-sdk/cookbook

Private package of short, runnable recipes for `graph-toolkit`. Each file in `src/` states a problem, solves it in a few lines and exports one function; `src/recipes.test.ts` checks every result with hand-computed values, and runs in CI, so a recipe cannot silently stop working when the API changes.

| Recipe                                        | Problem                                                        | Uses                                                |
| --------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------- |
| [`shortest-route`](src/shortest-route.ts)     | Shortest drive between two cities                              | `fromEdgeList`, `dijkstra`                          |
| [`task-order`](src/task-order.ts)             | Run tasks after their dependencies, spot cycles                | `topologicalSort`                                   |
| [`cheapest-network`](src/cheapest-network.ts) | Connect every site with the least cable                        | `minimumSpanningForest`                             |
| [`assign-workers`](src/assign-workers.ts)     | One job per worker at minimum total cost                       | `minimumCostAssignment`                             |
| [`delivery-tour`](src/delivery-tour.ts)       | Visit every stop once and return, cheaply                      | `travelingSalesman`, `approximateTravelingSalesman` |
| [`rank-pages`](src/rank-pages.ts)             | Best authorities and best hubs in a link graph                 | `hits`                                              |
| [`convert-formats`](src/convert-formats.ts)   | Give the same graph to Graphviz, Gephi, Cytoscape.js, NetworkX | `toDot`, `toGraphMl`, `toCytoscape`, `toNodeLink`   |

```sh
pnpm --filter @graph-sdk/cookbook test
```

Recipes import from the `graph-toolkit` facade; with `@graph-sdk/*` packages, import from the package that owns the function (see the [package table](../../README.md#packages)).
