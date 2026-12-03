# @graph-sdk/io

Importers and exporters, no runtime dependencies besides `core` and `matrix`. Functions are pure string ⇄ `Graph`.

## Usage

```ts
import { fromGraphMl, toDot, toJson } from '@graph-sdk/io';

const graph = fromGraphMl(xmlText);
toDot(graph); // Graphviz source
toJson(graph); // { directed, vertices, edges }
```

## Formats

| Format        | Export           | Import                                   | Notes                                                                                                                     |
| ------------- | ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| JSON          | `toJson`         | `fromJson`                               | Validated; keeps isolated vertices, order and vertex/edge attributes.                                                     |
| Cytoscape.js  | `toCytoscape`    | `fromCytoscape(text, { isDirected })`    | `{ data: { directed }, elements: { nodes, edges } }`; weights and scalar attributes; flat-array `elements` not read.      |
| Node-link     | `toNodeLink`     | `fromNodeLink`                           | NetworkX / d3 JSON: writes `links`, reads `links` or `edges`; ids may be numbers; edges need declared nodes.              |
| Edge list/CSV | `toEdgeList`     | `fromEdgeList(text, { isDirected })`     | `source target [weight]`, `#` comments. No isolated vertices. Streaming: `toEdgeListLines`, `fromEdgeListStream(chunks)`. |
| DOT           | `toDot`          | `fromDot`                                | Nodes, edges, chains, `weight`; no subgraphs/ports.                                                                       |
| GraphML       | `toGraphMl`      | `fromGraphMl`                            | `weight` as `<data>` on edges; flat structure only.                                                                       |
| GEXF          | `toGexf`         | `fromGexf`                               | `weight` attribute; no dynamics/viz extensions.                                                                           |
| GML           | `toGml`          | `fromGml`                                | Numeric ids, `label` = vertex name, `weight` attribute; other keys ignored.                                               |
| graph6        | `toGraph6`       | `fromGraph6`                             | Simple undirected graphs; vertices become `"0"`..`"n-1"`.                                                                 |
| sparse6       | `toSparse6`      | `fromSparse6`                            | Sparse simple undirected graphs (`:` prefix); no self-loops.                                                              |
| Pajek `.net`  | `toPajek`        | `fromPajek`                              | `*Vertices`, `*Edges` / `*Arcs`, weights; other sections ignored.                                                         |
| DIMACS        | `toDimacs`       | `fromDimacs`                             | `p edge` + `e` lines, or `p sp` + `a` lines; vertices numbered from 1.                                                    |
| Mermaid       | `toMermaid`      | `fromMermaid`                            | Flowcharts: `-->`, `---`, `\|w\|` weights, node labels; no subgraphs.                                                     |
| Binary        | `toBinary`       | `fromBinary`                             | Compact `Uint8Array` (varints, UTF-8, 1-byte unit weights); order kept, attributes not stored.                            |
| Adjacency CSV | `toAdjacencyCsv` | `fromAdjacencyCsv(text, { isDirected })` | Vertex ids become `"0"`..`"n-1"`.                                                                                         |

Invalid input throws `ParseError`; duplicate edges throw `DuplicateError` from `core`. XML and DOT parsing is regex-based and intentionally limited to the shapes these exporters write plus common hand-written files; nested/namespaced documents are out of scope.
