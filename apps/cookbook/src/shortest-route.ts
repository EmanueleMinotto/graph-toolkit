import { dijkstra, fromEdgeList, vertexId, type VertexId } from 'graph-toolkit';

// Problem: what is the shortest drive between two cities, and which way does it go?
// Solution: read the road map as an edge list (`from,to,kilometres`) and run Dijkstra.
const ROADS = `Milan,Bologna,215
Bologna,Florence,105
Florence,Rome,275
Milan,Genoa,150
Genoa,Florence,230`;

export interface Route {
  readonly distance: number;
  /** `undefined` when the two cities are not connected. */
  readonly route: readonly VertexId[] | undefined;
}

export function shortestRoute(from: string, to: string): Route {
  const tree = dijkstra(fromEdgeList(ROADS), vertexId(from));

  return { distance: tree.distanceTo(vertexId(to)), route: tree.pathTo(vertexId(to)) };
}
