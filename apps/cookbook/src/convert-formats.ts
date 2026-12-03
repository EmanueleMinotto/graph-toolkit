import { fromEdgeList, toCytoscape, toDot, toGraphMl, toNodeLink } from 'graph-toolkit';

// Problem: hand the same graph to other tools (Graphviz, Gephi, Cytoscape.js, NetworkX).
// Solution: every format has a `toX` writer and a `fromX` reader; they all go through `Graph`.
const EDGES = `a,b,2
b,c,3`;

export interface Exports {
  readonly dot: string;
  readonly graphml: string;
  readonly cytoscape: string;
  readonly nodeLink: string;
}

export function convertFormats(): Exports {
  const graph = fromEdgeList(EDGES);

  return {
    dot: toDot(graph),
    graphml: toGraphMl(graph),
    cytoscape: toCytoscape(graph),
    nodeLink: toNodeLink(graph),
  };
}
