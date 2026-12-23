# @graph-sdk/test-utils

Shared [fast-check](https://fast-check.dev) arbitraries and setup for the monorepo tests. Private: it is never published and lives in `devDependencies` only.

## Usage

Add it to the package's `devDependencies` (`"@graph-sdk/test-utils": "workspace:*"`, plus `fast-check`) and register the setup file in `vitest.config.ts`:

```ts
export default defineConfig({
  test: { setupFiles: ['@graph-sdk/test-utils/setup'] },
});
```

Then write properties against small random graphs:

```ts
import { arbDag, arbGraph } from '@graph-sdk/test-utils';
import fc from 'fast-check';

fc.assert(
  fc.property(arbGraph({ directed: true, weighted: true }), (graph) => {
    // every edge weight is in 1..9
  }),
);
```

Graphs are small on purpose (0 to 8 vertices by default, `maxN` to change it) and their vertices are named `"0"` to `"n-1"`.

## API

### Arbitraries

| Export              | Notes                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `arbGraph`          | Random graph. Options: `directed`, `weighted`, `minN`, `maxN`, `allowParallelEdges`, `allowSelfLoops`. |
| `arbConnectedGraph` | Connected (weakly, when directed) graph with 1 to `maxN` vertices: a random tree plus extra edges.     |
| `arbDag`            | Directed acyclic graph with shuffled ids, so ids do not follow topological order.                      |
| `arbTree`           | Undirected tree with 1 to `maxN` vertices and shuffled ids.                                            |
| `arbPermutation`    | Random permutation of `0..n-1`, for relabeling tests.                                                  |
| `arbEdgesAmong`     | A random subset of the given endpoint pairs, optionally weighted or repeated.                          |

### Building and comparing graphs

| Export          | Notes                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `buildGraph`    | `buildGraph(n, edges, options)` builds a graph on `"0".."n-1"` through `GraphBuilder`.              |
| `relabel`       | The same graph with vertex `k` renamed `permutation[k]`, to test that results ignore vertex names.  |
| `canonical`     | Order-independent description (direction, vertex set, weighted edge set) to compare with `toEqual`. |
| `name`, `range` | `name(i)` is the vertex id `"i"`; `range(n)` is `[0, ..., n-1]`.                                    |

### Run parameters

| Export          | Notes                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `./setup`       | Applies `globalParameters()` to fast-check: 100 runs, random seed, and `endOnFailure: false`; fast-check's failure message prints the seed and path to reproduce it. |
| `BRUTE_FORCE`   | Parameters (200 runs) for properties checked against an exhaustive oracle. Pass as the second argument of `fc.assert`.                                               |
| `UNDER_STRYKER` | `true` inside Stryker's test runners.                                                                                                                                |

Under Stryker the setup pins the seed and cuts runs to 20, so a mutation run is deterministic and fast. Outside it the seed stays random, so CI keeps exploring new inputs.

## Tests

`pnpm test` runs the tests of the arbitraries themselves.
