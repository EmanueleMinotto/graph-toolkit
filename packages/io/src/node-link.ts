import { type Graph } from '@graph-sdk/core';
import { ParseError } from './errors.js';
import { isRecord, parseJson, type Entry } from './internal/json-guards.js';
import { graphOfNodeLink } from './internal/node-link.js';

const INVALID = 'Invalid node-link document';
const LINK_KEYS = ['source', 'target', 'weight', 'key'];

/**
 * NetworkX / d3 node-link JSON: `{ directed, multigraph, graph, nodes: [{ id, ...attributes }],
 * links: [{ source, target, weight, ...attributes }] }`.
 */
export function toNodeLink(graph: Graph): string {
  const nodes = graph.vertices().map((id) => ({ ...graph.vertexAttributes(id), id }));
  const links = graph
    .edges()
    .map(({ source, target, weight, attributes }) => ({ ...attributes, source, target, weight }));

  return JSON.stringify({ directed: graph.directed, multigraph: false, graph: {}, nodes, links });
}

function entryList(value: unknown): readonly Entry[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new ParseError(INVALID);
  }

  const records = value.filter((item: unknown): item is Entry => isRecord(item));

  if (records.length !== value.length) {
    throw new ParseError(INVALID);
  }

  return records;
}

/**
 * Reads `nodes` and `links` (or `edges`, as newer NetworkX writes it). Numeric ids are read as
 * strings, `multigraph` and `graph` are ignored, every edge endpoint must be a listed node, and
 * parallel edges are rejected like in the other formats.
 */
export function fromNodeLink(text: string): Graph {
  const document = parseJson(text);

  if (!isRecord(document)) {
    throw new ParseError(INVALID);
  }

  return graphOfNodeLink({
    directed: document['directed'] === true,
    nodes: entryList(document['nodes']),
    links: entryList(document['links'] ?? document['edges']),
    format: 'node-link',
    linkKeys: LINK_KEYS,
  });
}
