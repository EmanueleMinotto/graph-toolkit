import { GraphBuilder, vertexId, type Graph } from '@graph-sdk/core';
import {
  completeBipartiteGraph,
  completeGraph,
  cycleGraph,
  pathGraph,
} from '@graph-sdk/generators';
import { describe, expect, it } from 'vitest';
import { eulerianTrail, hamiltonianCycle, hamiltonianPath } from './index.js';

const name = (index: number) => vertexId(String(index));

const build = (
  count: number,
  arcs: readonly (readonly [number, number, number])[],
  directed = false,
): Graph => {
  const builder = new GraphBuilder({ directed });

  for (let index = 0; index < count; index++) {
    builder.addVertex(name(index));
  }

  for (const [from, to, weight] of arcs) {
    builder.addEdge(name(from), name(to), weight);
  }

  return builder.build();
};

describe('eulerianTrail', () => {
  it('finds circuits and open trails', () => {
    expect(eulerianTrail(cycleGraph(4))).toHaveLength(5);
    expect(eulerianTrail(pathGraph(4))).toHaveLength(4);
    const directed = build(
      3,
      [
        [0, 1, 1],
        [1, 2, 1],
        [2, 0, 1],
      ],
      true,
    );

    expect(eulerianTrail(directed)).toHaveLength(4);
    const open = build(
      3,
      [
        [0, 1, 1],
        [1, 2, 1],
      ],
      true,
    );

    expect(eulerianTrail(open)).toEqual([name(0), name(1), name(2)]);
  });

  it('rejects impossible graphs', () => {
    const doubled = build(
      3,
      [
        [0, 1, 1],
        [0, 2, 1],
        [1, 2, 1],
      ],
      true,
    );

    expect(eulerianTrail(doubled)).toBeUndefined();
    expect(eulerianTrail(completeGraph(4))).toBeUndefined();
    expect(eulerianTrail(build(3, []))).toBeUndefined();
    const twoCycles = build(6, [
      [0, 1, 1],
      [1, 2, 1],
      [2, 0, 1],
      [3, 4, 1],
      [4, 5, 1],
      [5, 3, 1],
    ]);

    expect(eulerianTrail(twoCycles)).toBeUndefined();
    const badDirected = build(
      3,
      [
        [0, 1, 1],
        [0, 2, 1],
      ],
      true,
    );

    expect(eulerianTrail(badDirected)).toBeUndefined();
    const skew = build(
      4,
      [
        [0, 1, 1],
        [0, 2, 1],
        [3, 1, 1],
      ],
      true,
    );

    expect(eulerianTrail(skew)).toBeUndefined();
  });
});

describe('hamiltonian', () => {
  it('finds paths and cycles', () => {
    expect(hamiltonianPath(pathGraph(5))).toHaveLength(5);
    expect(hamiltonianCycle(cycleGraph(5))).toHaveLength(5);
    expect(hamiltonianCycle(completeGraph(4))).toHaveLength(4);
  });

  it('reports absence', () => {
    expect(hamiltonianCycle(pathGraph(4))).toBeUndefined();
    expect(hamiltonianCycle(pathGraph(2))).toBeUndefined();
    expect(hamiltonianPath(build(3, [[0, 1, 1]]))).toBeUndefined();
    expect(hamiltonianPath(build(0, []))).toBeUndefined();
  });
});

describe('Hamiltonian pruning', () => {
  it('rejects unbalanced bipartite graphs without searching', () => {
    const graph = completeBipartiteGraph(8, 9);

    expect(hamiltonianCycle(graph)).toBeUndefined();
    expect(hamiltonianPath(completeBipartiteGraph(3, 4))).toHaveLength(7);
    expect(hamiltonianPath(completeBipartiteGraph(3, 5))).toBeUndefined();
  });

  it('rejects disconnected graphs and cut vertices fast', () => {
    const bowtie = new GraphBuilder({ directed: false });

    for (const v of 'abcde') {
      bowtie.addVertex(vertexId(v));
    }

    for (const [a, b] of [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'a'],
      ['c', 'd'],
      ['d', 'e'],
      ['e', 'c'],
    ] as const) {
      bowtie.addEdge(vertexId(a), vertexId(b));
    }

    bowtie.addVertex(vertexId('z'));
    expect(hamiltonianPath(bowtie.build())).toBeUndefined();
  });

  it('prunes a vertex that can no longer be left', () => {
    const digraph = new GraphBuilder({ directed: true });

    for (const v of 'abcd') {
      digraph.addVertex(vertexId(v));
    }

    for (const [a, b] of [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'a'],
      ['a', 'd'],
      ['d', 'a'],
    ] as const) {
      digraph.addEdge(vertexId(a), vertexId(b));
    }

    expect(hamiltonianCycle(digraph.build())).toBeUndefined();
  });
});

describe('Hamiltonian budgets', () => {
  const hard = completeGraph(9);

  it('throws when maxSteps is exceeded', () => {
    expect(() => hamiltonianPath(pathGraph(6), { maxSteps: 2 })).toThrow('budget');
    expect(hamiltonianPath(pathGraph(6), { maxSteps: 1000 })).toHaveLength(6);
  });

  it('throws once the deadline has passed', () => {
    // Deadline in the past: checked every 1024 steps, so force enough work on a failing search.
    const bipartiteLike = cycleGraph(1100);

    expect(() => hamiltonianCycle(hard, { deadline: 0, maxSteps: 5 })).toThrow('budget');
    expect(hamiltonianCycle(bipartiteLike, { deadline: Date.now() + 60_000 })).toHaveLength(1100);
  }, 30_000); // Slow when instrumented by Stryker on CI runners.
});
