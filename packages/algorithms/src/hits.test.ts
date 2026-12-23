import { GraphBuilder, vertexId } from '@graph-sdk/core';
import { cycleGraph } from '@graph-sdk/generators';
import { arbGraph, buildGraph, name } from '@graph-sdk/test-utils';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { hits } from './index.js';

const GOLDEN = (1 + Math.sqrt(5)) / 2;
const total = (scores: ReadonlyMap<unknown, number>): number =>
  scores.values().reduce((sum, score) => sum + score, 0);

describe('hits', () => {
  // a -> c, b -> c, b -> d: the authority matrix [[2, 1], [1, 1]] has eigenvector (1, 1/φ).
  const graph = buildGraph(
    4,
    [
      [0, 2, 1],
      [1, 2, 1],
      [1, 3, 1],
    ],
    { directed: true },
  );

  it('matches the closed-form scores of a small bipartite digraph', () => {
    const { hubs, authorities } = hits(graph);

    expect(authorities.get(name(2))).toBeCloseTo(1 / GOLDEN, 8);
    expect(authorities.get(name(3))).toBeCloseTo(1 / GOLDEN ** 2, 8);
    expect(hubs.get(name(0))).toBeCloseTo(1 / GOLDEN ** 2, 8);
    expect(hubs.get(name(1))).toBeCloseTo(1 / GOLDEN, 8);
  });

  it('gives hubs and authorities that coincide on an undirected cycle', () => {
    const { hubs, authorities } = hits(cycleGraph(5));

    expect(hubs.values().every((score) => Math.abs(score - 0.2) < 1e-9)).toBe(true);
    expect(authorities.values().every((score) => Math.abs(score - 0.2) < 1e-9)).toBe(true);
  });

  it('scores a graph without edges uniformly, and an empty graph as empty', () => {
    const builder = new GraphBuilder({ directed: true });

    for (const id of ['a', 'b', 'c']) {
      builder.addVertex(vertexId(id));
    }

    expect(hits(builder.build()).hubs.get(vertexId('b'))).toBeCloseTo(1 / 3, 12);
    expect(hits(builder.build()).authorities.get(vertexId('c'))).toBeCloseTo(1 / 3, 12);
    expect(hits(new GraphBuilder({ directed: true }).build()).hubs.size).toBe(0);
  });

  it('stops at maxIterations and still returns normalized scores', () => {
    const { hubs, authorities } = hits(graph, { maxIterations: 1 });

    expect(total(hubs)).toBeCloseTo(1, 9);
    expect(total(authorities)).toBeCloseTo(1, 9);
  });

  it('keeps both vectors non-negative and summing to 1 on any digraph', async () => {
    await fc.assert(
      fc.property(arbGraph({ directed: true, allowSelfLoops: true }), (random) => {
        const { hubs, authorities } = hits(random);
        const all = [...hubs.values(), ...authorities.values()];

        expect(all.every((score) => score >= 0)).toBe(true);
        expect(total(hubs)).toBeCloseTo(random.vertexCount === 0 ? 0 : 1, 9);
        expect(total(authorities)).toBeCloseTo(random.vertexCount === 0 ? 0 : 1, 9);
      }),
    );
  });

  it('gives no hub score to a sink and no authority to a source, once there is an edge', async () => {
    await fc.assert(
      fc.property(
        arbGraph({ directed: true }).filter((random) => random.edgeCount > 0),
        (random) => {
          const { hubs, authorities } = hits(random);
          const sinks = random.vertices().filter((id) => random.neighbors(id).length === 0);
          const targets = new Set(random.edges().map((edge) => edge.target));
          const sources = random.vertices().filter((id) => !targets.has(id));

          expect(sinks.every((id) => hubs.get(id) === 0)).toBe(true);
          expect(sources.every((id) => authorities.get(id) === 0)).toBe(true);
        },
      ),
    );
  });
});
