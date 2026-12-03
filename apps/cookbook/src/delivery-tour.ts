import {
  approximateTravelingSalesman,
  fromEdgeList,
  travelingSalesman,
  type TspTour,
} from 'graph-toolkit';

// Problem: visit every stop once and come back, as cheaply as possible.
// Solution: `travelingSalesman` is exact but limited to 18 stops; `approximateTravelingSalesman`
// (nearest neighbour + 2-opt) takes any size on a complete, undirected graph, at the price of
// not always finding the optimum.
// Four stops on a unit square: neighbours cost 1, the two diagonals cost 2.
const STOPS = `A,B,1
B,C,1
C,D,1
D,A,1
A,C,2
B,D,2`;

export interface Tours {
  readonly exact: TspTour | undefined;
  readonly approximate: TspTour | undefined;
}

export function deliveryTour(): Tours {
  const graph = fromEdgeList(STOPS);

  return { exact: travelingSalesman(graph), approximate: approximateTravelingSalesman(graph) };
}
