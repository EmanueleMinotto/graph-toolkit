import { fromEdgeList, hits, type VertexId } from 'graph-toolkit';

// Problem: which pages are the best "authorities" (pointed to by good hubs) and which are the
// best "hubs" (pointing to good authorities)?
// Solution: HITS on the link graph (`from,to`), which scores every page twice.
const LINKS = `home,about
home,blog
blog,about
about,home`;

const best = (scores: ReadonlyMap<VertexId, number>): string | undefined =>
  [...scores].toSorted((left, right) => right[1] - left[1]).at(0)?.[0];

export interface Ranking {
  readonly topAuthority: string | undefined;
  readonly topHub: string | undefined;
}

export function rankPages(): Ranking {
  const { hubs, authorities } = hits(fromEdgeList(LINKS, { isDirected: true }));

  return { topAuthority: best(authorities), topHub: best(hubs) };
}
