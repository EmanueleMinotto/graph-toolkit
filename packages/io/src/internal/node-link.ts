import { type Graph } from '@graph-sdk/core';
import { ParseError } from '../errors.js';
import { assembleGraph, type ParsedEdge } from './assemble.js';
import { attributesOf, type Entry } from './json-guards.js';

export interface NodeLinkDocument {
  readonly directed: boolean;
  readonly nodes: readonly Entry[];
  readonly links: readonly Entry[];
  /** Format name used in error messages. */
  readonly format: string;
  /** Keys of a link that are not attributes. */
  readonly linkKeys: readonly string[];
}

const NODE_KEYS = ['id'];

function nameOf(value: unknown, format: string): string {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  throw new ParseError(`Invalid ${format} document: vertex ids must be strings or numbers`);
}

function weightOf(value: unknown, format: string): number {
  if (value === undefined) {
    return 1;
  }

  if (typeof value === 'number') {
    return value;
  }

  throw new ParseError(`Invalid ${format} document: edge weights must be numbers`);
}

/**
 * Builds the graph of a node/link document. Every edge endpoint must be a declared node, so no
 * vertex is ever created implicitly (and no vertex name can reach `Object.prototype`).
 */
export function graphOfNodeLink(document: NodeLinkDocument): Graph {
  const { directed, nodes, links, format, linkKeys } = document;
  const names = nodes.map((node) => nameOf(node['id'], format));
  const declared = new Set(names);
  const vertexAttributes = Object.fromEntries(
    nodes.map((node, index) => [names[index]!, attributesOf(node, NODE_KEYS) ?? {}] as const),
  );
  const edges = links.map((link): ParsedEdge => {
    const source = nameOf(link['source'], format);
    const target = nameOf(link['target'], format);

    if (!declared.has(source) || !declared.has(target)) {
      throw new ParseError(`Invalid ${format} document: an edge joins an undeclared node`);
    }

    const attributes = attributesOf(link, linkKeys);

    return {
      source,
      target,
      weight: weightOf(link['weight'], format),
      ...(attributes && { attributes }),
    };
  });

  return assembleGraph({ directed, vertices: names, edges, vertexAttributes });
}
