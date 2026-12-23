import { GraphError } from '@graph-sdk/core';
import { arbConnectedGraph, arbGraph } from '@graph-sdk/test-utils';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { randomWalks, spectralEmbedding } from './index.js';

const arbDirected = arbGraph({ directed: true, weighted: true, allowSelfLoops: true });
const arbSettings = fc.record({
  walksPerVertex: fc.integer({ min: 1, max: 4 }),
  length: fc.integer({ min: 1, max: 8 }),
  seed: fc.integer({ min: 0, max: 1000 }),
  isWeighted: fc.boolean(),
});
const arbBadCount = fc.oneof(
  fc.integer({ max: 0 }),
  fc.double({ noInteger: true, noNaN: true, noDefaultInfinity: true }),
  fc.constant(NaN),
  fc.constant(Infinity),
);

describe('randomWalks properties', () => {
  it('starts walksPerVertex walks at every vertex, in graph order', async () => {
    await fc.assert(
      fc.property(arbDirected, arbSettings, (graph, settings) => {
        const walks = randomWalks(graph, settings);

        expect(walks).toHaveLength(graph.vertexCount * settings.walksPerVertex);

        for (const [index, path] of walks.entries()) {
          expect(path[0]).toBe(graph.vertexAt(Math.floor(index / settings.walksPerVertex)));
        }
      }),
    );
  });

  it('only follows outgoing edges and never exceeds the requested length', async () => {
    await fc.assert(
      fc.property(arbDirected, arbSettings, (graph, settings) => {
        for (const path of randomWalks(graph, settings)) {
          expect(path.length).toBeGreaterThanOrEqual(1);
          expect(path.length).toBeLessThanOrEqual(settings.length);

          for (const [index, to] of path.slice(1).entries()) {
            expect(graph.hasEdge(path[index]!, to)).toBe(true);
          }
        }
      }),
    );
  });

  it('stops before the requested length only at a vertex without outgoing edges', async () => {
    await fc.assert(
      fc.property(arbDirected, arbSettings, (graph, settings) => {
        const early = randomWalks(graph, settings).filter((path) => path.length < settings.length);

        expect(early.every((path) => graph.neighbors(path.at(-1)!).length === 0)).toBe(true);
      }),
    );
  });

  it('returns identical walks for identical options', async () => {
    await fc.assert(
      fc.property(arbDirected, arbSettings, (graph, settings) => {
        expect(randomWalks(graph, settings)).toEqual(randomWalks(graph, settings));
      }),
    );
  });

  it('rejects a walksPerVertex or length that is not a positive integer', async () => {
    await fc.assert(
      fc.property(arbDirected, arbBadCount, (graph, bad) => {
        expect(() => randomWalks(graph, { walksPerVertex: bad })).toThrow(GraphError);
        expect(() => randomWalks(graph, { length: bad })).toThrow(GraphError);
      }),
    );
  });
});

describe('spectralEmbedding properties', () => {
  const arbCase = arbConnectedGraph({ maxN: 7 })
    .filter((graph) => graph.vertexCount >= 2)
    .chain((graph) =>
      fc
        .integer({ min: 1, max: graph.vertexCount - 1 })
        .map((dimensions) => ({ graph, dimensions })),
    );

  it('gives every vertex exactly `dimensions` finite coordinates', async () => {
    await fc.assert(
      fc.property(arbCase, ({ graph, dimensions }) => {
        const embedding = spectralEmbedding(graph, { dimensions });

        expect([...embedding.keys()]).toEqual(graph.vertices());

        for (const vector of embedding.values()) {
          expect(vector).toHaveLength(dimensions);
          expect(vector.every((value) => Number.isFinite(value))).toBe(true);
        }
      }),
    );
  });

  it('is deterministic', async () => {
    await fc.assert(
      fc.property(arbCase, ({ graph, dimensions }) => {
        expect(spectralEmbedding(graph, { dimensions })).toEqual(
          spectralEmbedding(graph, { dimensions }),
        );
      }),
    );
  });

  it('rejects dimensions outside [1, n - 1]', async () => {
    await fc.assert(
      fc.property(arbCase, fc.integer({ min: 0, max: 3 }), ({ graph }, excess) => {
        expect(() => spectralEmbedding(graph, { dimensions: graph.vertexCount + excess })).toThrow(
          GraphError,
        );

        expect(() => spectralEmbedding(graph, { dimensions: -excess })).toThrow(GraphError);
      }),
    );
  });
});
