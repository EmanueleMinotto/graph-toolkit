import { GraphBuilder, vertexId } from '@graph-sdk/core';
import {
  completeBipartiteGraph,
  completeGraph,
  cycleGraph,
  pathGraph,
} from '@graph-sdk/generators';
import { describe, expect, it } from 'vitest';
import {
  independenceNumber,
  isKVertexConnected,
  maximumIndependentSet,
  vertexConnectivity,
} from './index.js';

describe('vertexConnectivity', () => {
  it('matches known families', () => {
    expect(vertexConnectivity(completeGraph(5))).toBe(4);
    expect(vertexConnectivity(cycleGraph(6))).toBe(2);
    expect(vertexConnectivity(pathGraph(4))).toBe(1);
    expect(vertexConnectivity(completeBipartiteGraph(3, 4))).toBe(3);
    expect(vertexConnectivity(new GraphBuilder().build())).toBe(0);
  });

  it('is zero when disconnected and handles directed graphs', () => {
    const split = new GraphBuilder().addVertex(vertexId('a')).addVertex(vertexId('b')).build();
    const ring = new GraphBuilder({ directed: true });

    for (const v of 'abc') {
      ring.addVertex(vertexId(v));
    }

    for (const [a, b] of [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'a'],
    ] as const) {
      ring.addEdge(vertexId(a), vertexId(b));
    }

    expect(vertexConnectivity(split)).toBe(0);
    expect(vertexConnectivity(ring.build())).toBe(1);
  });

  it('checks k-connectivity', () => {
    expect(isKVertexConnected(cycleGraph(6), 2)).toBe(true);
    expect(isKVertexConnected(cycleGraph(6), 3)).toBe(false);
    expect(isKVertexConnected(completeGraph(3), 3)).toBe(false);
  });
});

describe('independence number', () => {
  it('matches known families', () => {
    expect(independenceNumber(completeGraph(4))).toBe(1);
    expect(independenceNumber(cycleGraph(5))).toBe(2);
    expect(independenceNumber(pathGraph(5))).toBe(3);
    expect(independenceNumber(completeBipartiteGraph(3, 4))).toBe(4);
    expect(maximumIndependentSet(new GraphBuilder().build())).toEqual([]);
  });

  it('rejects directed graphs', () => {
    expect(() => independenceNumber(new GraphBuilder({ directed: true }).build())).toThrow(
      'undirected',
    );
  });
});
