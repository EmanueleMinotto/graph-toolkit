import { GraphBuilder, GraphError, vertexId, type Graph } from '@graph-sdk/core';
import { completeGraph, pathGraph } from '@graph-sdk/generators';
import { arbGraph, BRUTE_FORCE, buildGraph, name, range } from '@graph-sdk/test-utils';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { approximateTravelingSalesman, travelingSalesman } from './index.js';

const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(vertexId) as [
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
];

/** K4 whose cheapest tours are a-b-c-d-a and its reverse (cost 4); the diagonals cost 3. */
const square = (): Graph => {
  const builder = new GraphBuilder();

  for (const id of [a, b, c, d]) {
    builder.addVertex(id);
  }

  for (const [from, to, weight] of [
    [a, b, 1],
    [b, c, 1],
    [c, d, 1],
    [d, a, 1],
    [a, c, 3],
    [b, d, 3],
  ] as const) {
    builder.addEdge(from, to, weight);
  }

  return builder.build();
};

const cheapest = (graph: Graph, from: string, to: string): number =>
  Math.min(
    ...graph.edgesBetween(vertexId(from), vertexId(to)).map(({ weight }) => weight),
    ...(graph.directed
      ? []
      : graph.edgesBetween(vertexId(to), vertexId(from)).map(({ weight }) => weight)),
  );

const closedCost = (graph: Graph, order: readonly string[]): number =>
  order.reduce(
    (sum, from, index) => sum + cheapest(graph, from, order[(index + 1) % order.length]!),
    0,
  );

const permutations = (items: readonly string[]): string[][] =>
  items.length === 0
    ? [[]]
    : items.flatMap((item, index) =>
        permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [
          item,
          ...rest,
        ]),
      );

/** Exhaustive optimum with the first vertex fixed; `Infinity` when no closed tour exists. */
const bruteForce = (graph: Graph): number => {
  const [first, ...others] = graph.vertices();

  return Math.min(...permutations(others).map((order) => closedCost(graph, [first!, ...order])));
};

const sorted = (ids: readonly string[]): string[] =>
  ids.toSorted((left, right) => left.localeCompare(right));

describe('travelingSalesman', () => {
  it('finds the cheapest tour of a small graph, starting at the first vertex', () => {
    const result = travelingSalesman(square());

    expect(result?.cost).toBe(4);
    expect(result?.vertices[0]).toBe(a);
    expect(sorted(result?.vertices ?? [])).toEqual([a, b, c, d]);
  });

  it('respects the direction of the edges', () => {
    const graph = new GraphBuilder({ directed: true })
      .addVertex(a)
      .addVertex(b)
      .addVertex(c)
      .addEdge(a, b, { weight: 1 })
      .addEdge(b, c, { weight: 2 })
      .addEdge(c, a, { weight: 3 })
      .addEdge(b, a, { weight: 10 })
      .addEdge(c, b, { weight: 10 })
      .addEdge(a, c, { weight: 10 })
      .build();

    expect(travelingSalesman(graph)).toEqual({ vertices: [a, b, c], cost: 6 });
  });

  it('uses the cheapest of parallel edges and ignores self-loops', () => {
    const graph = new GraphBuilder({ allowParallelEdges: true })
      .addVertex(a)
      .addVertex(b)
      .addVertex(c)
      .addEdge(a, b, { weight: 5 })
      .addEdge(a, b, { weight: 2 })
      .addEdge(b, c, { weight: 1 })
      .addEdge(a, c, { weight: 1 })
      .addEdge(a, a, { weight: 0 })
      .build();

    expect(travelingSalesman(graph)?.cost).toBe(4);
  });

  it('returns undefined when no closed tour exists, or below 3 vertices', () => {
    expect(travelingSalesman(pathGraph(4))).toBeUndefined();
    expect(travelingSalesman(pathGraph(2))).toBeUndefined();
  });

  it('refuses graphs too large for the exact algorithm', () => {
    expect(() => travelingSalesman(completeGraph(19))).toThrow(GraphError);
  });

  it('stops when the signal is aborted', () => {
    const signal = {
      aborted: true,
      throwIfAborted: (): void => {
        throw new Error('stop');
      },
    };

    expect(() => travelingSalesman(square(), { signal })).toThrow('stop');
  });

  it('runs to the end with a signal that is never aborted', () => {
    const signal = { aborted: false, throwIfAborted: (): void => undefined };

    expect(travelingSalesman(square(), { signal })?.cost).toBe(4);
  });

  it('matches an exhaustive search on random directed and undirected graphs', async () => {
    await fc.assert(
      fc.property(
        fc.boolean().chain((directed) => arbGraph({ directed, weighted: true, minN: 3, maxN: 6 })),
        (graph) => {
          const result = travelingSalesman(graph);

          expect(result?.cost ?? Infinity).toBe(bruteForce(graph));
          expect(closedCost(graph, result?.vertices ?? [])).toBe(result?.cost ?? 0);
        },
      ),
      BRUTE_FORCE,
    );
  });
});

describe('approximateTravelingSalesman', () => {
  const arbComplete = fc.integer({ min: 3, max: 7 }).chain((n) => {
    const pairs = range(n).flatMap((from) =>
      range(n)
        .filter((to) => to > from)
        .map((to) => [from, to] as const),
    );

    return fc
      .array(fc.integer({ min: 1, max: 9 }), { minLength: pairs.length, maxLength: pairs.length })
      .map((weights) =>
        buildGraph(
          n,
          pairs.map(([from, to], index) => [from, to, weights[index]!]),
        ),
      );
  });

  it('returns an optimal tour on the small square', () => {
    expect(approximateTravelingSalesman(square())?.cost).toBe(4);
  });

  it('returns a valid tour that costs what it claims and never beats the optimum', async () => {
    await fc.assert(
      fc.property(arbComplete, (graph) => {
        const result = approximateTravelingSalesman(graph)!;
        const exact = travelingSalesman(graph)!;

        expect(result.vertices[0]).toBe(name(0));
        expect(sorted(result.vertices)).toEqual(sorted(graph.vertices()));
        expect(closedCost(graph, result.vertices)).toBe(result.cost);
        expect(result.cost).toBeGreaterThanOrEqual(exact.cost);
      }),
    );
  });

  it('is deterministic and handles graphs the exact algorithm refuses', () => {
    const big = completeGraph(30);

    expect(approximateTravelingSalesman(big)).toEqual(approximateTravelingSalesman(big));
    expect(approximateTravelingSalesman(big)?.vertices).toHaveLength(30);
  });

  it('returns undefined below 3 vertices, even without the edge', () => {
    expect(
      approximateTravelingSalesman(new GraphBuilder().addVertex(a).addVertex(b).build()),
    ).toBeUndefined();
  });

  it('rejects directed and incomplete graphs', () => {
    expect(() => approximateTravelingSalesman(completeGraph(4, { directed: true }))).toThrow(
      GraphError,
    );

    expect(() => approximateTravelingSalesman(pathGraph(4))).toThrow(GraphError);
  });
});
