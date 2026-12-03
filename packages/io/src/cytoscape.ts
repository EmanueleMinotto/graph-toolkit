import { type Graph } from '@graph-sdk/core';
import { ParseError } from './errors.js';
import { isRecord, parseJson, type Entry } from './internal/json-guards.js';
import { graphOfNodeLink } from './internal/node-link.js';

export interface CytoscapeOptions {
  /** Overrides the `data.directed` flag of the document; read as undirected when neither is set. */
  readonly isDirected?: boolean;
}

const INVALID = 'Invalid Cytoscape JSON document';
const EDGE_KEYS = ['id', 'source', 'target', 'weight'];

/**
 * Cytoscape.js JSON: `{ data: { directed }, elements: { nodes: [{ data: { id, ...attributes } }],
 * edges: [{ data: { source, target, weight, ...attributes } }] } }`.
 */
export function toCytoscape(graph: Graph): string {
  const nodes = graph.vertices().map((id) => ({ data: { ...graph.vertexAttributes(id), id } }));
  const edges = graph.edges().map(({ source, target, weight, attributes }) => ({
    data: { ...attributes, source, target, weight },
  }));

  return JSON.stringify({ data: { directed: graph.directed }, elements: { nodes, edges } });
}

function dataList(value: unknown): readonly Entry[] {
  if (value === undefined) {
    return [];
  }

  const data = Array.isArray(value)
    ? value.map((element: unknown) => (isRecord(element) ? element['data'] : undefined))
    : [undefined];
  const records = data.filter((item): item is Entry => isRecord(item));

  if (records.length !== data.length) {
    throw new ParseError(INVALID);
  }

  return records;
}

const isDeclaredDirected = (document: Entry): boolean => {
  const meta = document['data'];

  return isRecord(meta) && meta['directed'] === true;
};

/**
 * Reads the `{ nodes, edges }` form of `elements` (not the flat array form). Numeric ids are read
 * as strings; non-scalar data fields are dropped; every edge endpoint must be a listed node.
 */
export function fromCytoscape(text: string, options: CytoscapeOptions = {}): Graph {
  const document = parseJson(text);
  const elements = isRecord(document) ? document['elements'] : undefined;

  if (!isRecord(document) || !isRecord(elements)) {
    throw new ParseError(INVALID);
  }

  return graphOfNodeLink({
    directed: options.isDirected ?? isDeclaredDirected(document),
    nodes: dataList(elements['nodes']),
    links: dataList(elements['edges']),
    format: 'Cytoscape',
    linkKeys: EDGE_KEYS,
  });
}
