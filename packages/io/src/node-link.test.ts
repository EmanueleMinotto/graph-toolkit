import { GraphBuilder, vertexId } from '@graph-sdk/core';
import { describe, expect, it } from 'vitest';
import { fromNodeLink, ParseError, toNodeLink } from './index.js';

const [a, b, c] = ['a', 'b', 'c'].map(vertexId) as [
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
];

const NODES = '"nodes":[{"id":"a"},{"id":"b"}]';

describe('node-link', () => {
  it('writes the NetworkX shape', () => {
    const graph = new GraphBuilder({ directed: true })
      .addVertex(a, { label: 'start' })
      .addVertex(b)
      .addEdge(a, b, { weight: 4, attributes: { kind: 'road' } })
      .build();

    expect(JSON.parse(toNodeLink(graph))).toEqual({
      directed: true,
      multigraph: false,
      graph: {},
      nodes: [{ label: 'start', id: 'a' }, { id: 'b' }],
      links: [{ kind: 'road', source: 'a', target: 'b', weight: 4 }],
    });
  });

  it('round-trips attributes, weights and isolated vertices', () => {
    const graph = new GraphBuilder()
      .addVertex(a, { label: 'start', depth: 0 })
      .addVertex(b)
      .addVertex(c)
      .addEdge(a, b, { weight: 4, attributes: { kind: 'road', open: true } })
      .build();
    const copy = fromNodeLink(toNodeLink(graph));

    expect(copy.vertices()).toEqual([a, b, c]);
    expect(copy.vertexAttributes(a)).toEqual({ label: 'start', depth: 0 });
    expect(copy.vertexAttributes(b)).toEqual({});

    expect(copy.edgesBetween(a, b)).toEqual([
      { source: a, target: b, weight: 4, attributes: { kind: 'road', open: true } },
    ]);
  });

  it('reads what nx.node_link_data writes for path_graph(3)', () => {
    const graph = fromNodeLink(
      '{"directed":false,"multigraph":false,"graph":{},"nodes":[{"id":0},{"id":1},{"id":2}],' +
        '"links":[{"source":0,"target":1},{"source":1,"target":2}]}',
    );

    expect(graph.vertices()).toEqual(['0', '1', '2']);
    expect(graph.edges().map(({ weight }) => weight)).toEqual([1, 1]);
    expect(graph.directed).toBe(false);
  });

  it('reads the edges key, directed graphs, weights and multigraph keys', () => {
    const graph = fromNodeLink(
      `{"directed":true,${NODES},"edges":[{"source":"a","target":"b","weight":2.5,"key":0,"tags":["x"],"kind":"road"}]}`,
    );

    expect(graph.directed).toBe(true);

    expect(graph.edges()).toEqual([
      { source: 'a', target: 'b', weight: 2.5, attributes: { kind: 'road' } },
    ]);
  });

  it('reads a missing direction as undirected and missing lists as empty', () => {
    expect(fromNodeLink(`{${NODES}}`).directed).toBe(false);
    expect(fromNodeLink(`{${NODES}}`).edgeCount).toBe(0);
    expect(fromNodeLink('{}').vertexCount).toBe(0);
  });

  it.each([
    ['text that is not JSON', 'nope'],
    ['a non-object document', '[]'],
    ['nodes that are not a list', '{"nodes":{}}'],
    ['links that are not a list', `{${NODES},"links":5}`],
    ['a node that is not an object', '{"nodes":[1]}'],
    ['a boolean node id', '{"nodes":[{"id":true}]}'],
    ['an infinite node id', '{"nodes":[{"id":1e999}]}'],
    ['a link without a source', `{${NODES},"links":[{"target":"b"}]}`],
    ['a link from an undeclared node', `{${NODES},"links":[{"source":"x","target":"b"}]}`],
    ['a link to an undeclared node', `{${NODES},"links":[{"source":"a","target":"x"}]}`],
    ['a non-numeric weight', `{${NODES},"links":[{"source":"a","target":"b","weight":"heavy"}]}`],
  ])('rejects %s', (_, text) => {
    expect(() => fromNodeLink(text)).toThrow(ParseError);
  });
});
