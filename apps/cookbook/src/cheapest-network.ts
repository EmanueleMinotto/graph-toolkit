import { fromEdgeList, minimumSpanningForest } from 'graph-toolkit';

// Problem: connect every site with the least total cable.
// Solution: the minimum spanning tree of the graph of possible links (`site,site,cost`).
const CABLES = `A,B,4
A,C,1
B,C,2
B,D,5
C,D,8
C,E,10
D,E,3`;

const byText = (left: string, right: string): number => left.localeCompare(right);

export interface Network {
  readonly cost: number;
  /** Chosen links, as `A-B` with the names in alphabetical order. */
  readonly links: readonly string[];
}

export function cheapestNetwork(): Network {
  const forest = minimumSpanningForest(fromEdgeList(CABLES));
  const links = forest.edges.map(({ source, target }) =>
    [source, target].toSorted(byText).join('-'),
  );

  return { cost: forest.totalWeight, links: links.toSorted(byText) };
}
