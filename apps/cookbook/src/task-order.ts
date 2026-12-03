import { fromEdgeList, topologicalSort } from 'graph-toolkit';

// Problem: in which order can tasks run so that every task comes after what it depends on?
// Solution: a directed graph (`before,after`) and a topological sort. `undefined` means the
// dependencies contain a cycle, so no order exists.
const STEPS = ['design,build', 'build,test', 'build,docs', 'test,release', 'docs,release'];

export function taskOrder(
  extraDependencies: readonly string[] = [],
): readonly string[] | undefined {
  const graph = fromEdgeList([...STEPS, ...extraDependencies].join('\n'), { isDirected: true });

  return topologicalSort(graph);
}
