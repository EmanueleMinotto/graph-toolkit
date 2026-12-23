import type { Graph, VertexId } from '@graph-sdk/core';
import { arbDag, arbGraph } from '@graph-sdk/test-utils';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  bfs,
  bfsIterator,
  connectedComponents,
  dfs,
  dfsIterator,
  stronglyConnectedComponents,
  topologicalSort,
} from './index.js';

const arbUndirected = arbGraph({ directed: false, allowSelfLoops: true });
const arbDirected = arbGraph({ directed: true, allowSelfLoops: true });
const arbStart: fc.Arbitrary<readonly [Graph, VertexId]> = arbDirected
  .filter((graph) => graph.vertexCount > 0)
  .chain((graph) => fc.constantFrom(...graph.vertices()).map((start) => [graph, start] as const));

const byText = (left: string, right: string): number => left.localeCompare(right);
const sorted = (ids: readonly VertexId[]): VertexId[] => ids.toSorted(byText);
const componentOf = (components: readonly (readonly VertexId[])[]): Map<VertexId, number> =>
  new Map(components.flatMap((component, index) => component.map((id) => [id, index] as const)));

describe('traversal properties', () => {
  it('bfs and dfs visit the same vertices once each, starting at the source', async () => {
    await fc.assert(
      fc.property(arbStart, ([graph, start]) => {
        const order = bfs(graph, start);

        expect(order[0]).toBe(start);
        expect(new Set(order).size).toBe(order.length);
        expect(sorted(order)).toEqual(sorted(dfs(graph, start)));
      }),
    );
  });

  it('lazy iterators yield exactly what the eager traversals return', async () => {
    await fc.assert(
      fc.property(arbStart, ([graph, start]) => {
        expect([...bfsIterator(graph, start)]).toEqual(bfs(graph, start));
        expect([...dfsIterator(graph, start)]).toEqual(dfs(graph, start));
      }),
    );
  });

  it('connected components partition the vertices and no edge crosses two of them', async () => {
    await fc.assert(
      fc.property(arbUndirected, (graph) => {
        const components = connectedComponents(graph);
        const owner = componentOf(components);

        expect(sorted(components.flat())).toEqual(sorted(graph.vertices()));

        for (const { source, target } of graph.edges()) {
          expect(owner.get(source)).toBe(owner.get(target));
        }
      }),
    );
  });

  it('each connected component is exactly what bfs reaches from any of its vertices', async () => {
    await fc.assert(
      fc.property(arbUndirected, (graph) => {
        for (const component of connectedComponents(graph)) {
          expect(sorted(bfs(graph, component[0]!))).toEqual(sorted(component));
        }
      }),
    );
  });

  it('two vertices share a strongly connected component iff each reaches the other', async () => {
    await fc.assert(
      fc.property(arbDirected, (graph) => {
        const components = stronglyConnectedComponents(graph);
        const owner = componentOf(components);

        expect(sorted(components.flat())).toEqual(sorted(graph.vertices()));

        for (const from of graph.vertices()) {
          const reach = new Set(dfs(graph, from));

          for (const to of graph.vertices()) {
            const mutual = reach.has(to) && dfs(graph, to).includes(from);

            expect(owner.get(from) === owner.get(to)).toBe(mutual);
          }
        }
      }),
    );
  });

  it('topological order of a DAG is a permutation that respects every edge', async () => {
    await fc.assert(
      fc.property(arbDag(), (graph) => {
        const order = topologicalSort(graph);
        const position = new Map(order?.map((id, index) => [id, index] as const));

        expect(sorted(order ?? [])).toEqual(sorted(graph.vertices()));

        for (const { source, target } of graph.edges()) {
          expect(position.get(source)!).toBeLessThan(position.get(target)!);
        }
      }),
    );
  });

  it('topologicalSort returns undefined exactly when a cycle exists', async () => {
    await fc.assert(
      fc.property(arbDirected, (graph) => {
        const cyclic =
          graph.edges().some(({ source, target }) => source === target) ||
          stronglyConnectedComponents(graph).some((component) => component.length > 1);

        expect(topologicalSort(graph) === undefined).toBe(cyclic);
      }),
    );
  });
});
