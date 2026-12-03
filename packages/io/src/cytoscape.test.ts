import { GraphBuilder, vertexId } from '@graph-sdk/core';
import { describe, expect, it } from 'vitest';
import { fromCytoscape, ParseError, toCytoscape } from './index.js';

const [a, b, c] = ['a', 'b', 'c'].map(vertexId) as [
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
  ReturnType<typeof vertexId>,
];

const edgeOf = (source: string, target: string, extra = ''): string =>
  `{"data":{"source":"${source}","target":"${target}"${extra}}}`;
const document = (nodes: string, edges: string, extra = ''): string =>
  `{${extra}"elements":{"nodes":[${nodes}],"edges":[${edges}]}}`;
const AB = '{"data":{"id":"a"}},{"data":{"id":"b"}}';

describe('cytoscape', () => {
  it('writes the elements form with the direction in the graph data', () => {
    const graph = new GraphBuilder({ directed: true })
      .addVertex(a, { label: 'start' })
      .addVertex(b)
      .addEdge(a, b, { weight: 4, attributes: { kind: 'road' } })
      .build();

    expect(JSON.parse(toCytoscape(graph))).toEqual({
      data: { directed: true },
      elements: {
        nodes: [{ data: { label: 'start', id: 'a' } }, { data: { id: 'b' } }],
        edges: [{ data: { kind: 'road', source: 'a', target: 'b', weight: 4 } }],
      },
    });
  });

  it('round-trips attributes, weights and isolated vertices', () => {
    const graph = new GraphBuilder()
      .addVertex(a, { label: 'start', depth: 0 })
      .addVertex(b)
      .addVertex(c)
      .addEdge(a, b, { weight: 4, attributes: { kind: 'road', open: true } })
      .build();
    const copy = fromCytoscape(toCytoscape(graph));

    expect(copy.vertices()).toEqual([a, b, c]);
    expect(copy.vertexAttributes(a)).toEqual({ label: 'start', depth: 0 });
    expect(copy.vertexAttributes(b)).toEqual({});

    expect(copy.edgesBetween(a, b)).toEqual([
      { source: a, target: b, weight: 4, attributes: { kind: 'road', open: true } },
    ]);
  });

  it('reads a document written by Cytoscape.js: numeric ids, extra fields, no weights', () => {
    const graph = fromCytoscape(
      '{"elements":{"nodes":[{"data":{"id":1,"name":"x","tags":["t"]},"position":{"x":1,"y":2}},' +
        '{"data":{"id":2}}],"edges":[{"data":{"id":"e1","source":1,"target":2,"w":[1]}}]}}',
    );

    expect(graph.vertices()).toEqual(['1', '2']);
    expect(graph.vertexAttributes(vertexId('1'))).toEqual({ name: 'x' });
    expect(graph.edges()).toEqual([{ source: '1', target: '2', weight: 1 }]);
    expect(graph.directed).toBe(false);
  });

  it('takes the direction from the document unless the option overrides it', () => {
    const directed = document(AB, edgeOf('a', 'b'), '"data":{"directed":true},');

    expect(fromCytoscape(directed).directed).toBe(true);
    expect(fromCytoscape(directed, { isDirected: false }).directed).toBe(false);
    expect(fromCytoscape(document(AB, edgeOf('a', 'b')), { isDirected: true }).directed).toBe(true);
    expect(fromCytoscape(document(AB, '', '"data":{"directed":false},')).directed).toBe(false);
  });

  it('reads missing node and edge lists as empty', () => {
    expect(fromCytoscape('{"elements":{}}').vertexCount).toBe(0);
  });

  it.each([
    ['text that is not JSON', 'nope'],
    ['a non-object document', '[]'],
    ['a document without elements', '{}'],
    ['the flat array form of elements', '{"elements":[]}'],
    ['nodes that are not a list', '{"elements":{"nodes":{}}}'],
    ['a node that is not an object', '{"elements":{"nodes":[1]}}'],
    ['a node without data', '{"elements":{"nodes":[{}]}}'],
    ['a boolean node id', document('{"data":{"id":true}}', '')],
    ['an infinite node id', document('{"data":{"id":1e999}}', '')],
    ['an edge without a source', document(AB, '{"data":{"target":"b"}}')],
    ['an edge from an undeclared node', document(AB, edgeOf('x', 'b'))],
    ['an edge to an undeclared node', document(AB, edgeOf('a', 'x'))],
    ['a non-numeric weight', document(AB, edgeOf('a', 'b', ',"weight":"heavy"'))],
  ])('rejects %s', (_, text) => {
    expect(() => fromCytoscape(text)).toThrow(ParseError);
  });
});
