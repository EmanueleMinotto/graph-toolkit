import { GraphError, type AbortOptions, type AbortSignalLike, type Csr } from '@graph-sdk/core';

/** Synchronous limits, checked without the event loop. */
export interface Limits {
  /** Maximum number of search nodes to expand. */
  readonly maxSteps?: number | undefined;
  /** Absolute `Date.now()` timestamp after which the search gives up. */
  readonly deadline?: number | undefined;
}

interface Budget extends Limits {
  steps: number;
}

const CLOCK_INTERVAL = 1024;

function spend(budget: Budget): void {
  budget.steps++;

  const overSteps = budget.maxSteps !== undefined && budget.steps > budget.maxSteps;
  const overTime =
    budget.deadline !== undefined &&
    budget.steps % CLOCK_INTERVAL === 0 &&
    Date.now() > budget.deadline;

  if (overSteps || overTime) {
    throw new GraphError('Hamiltonian search budget exhausted');
  }
}

interface Search {
  readonly csr: Csr;
  readonly visited: Uint8Array;
  readonly path: number[];
  readonly mustClose: boolean;
  readonly signal: AbortSignalLike | undefined;
  readonly budget: Budget;
}

function step(search: Search): boolean {
  const { csr, visited, path } = search;
  const last = path.at(-1)!;

  if (path.length === visited.length) {
    return (
      !search.mustClose ||
      csr.targets.slice(csr.offsets[last], csr.offsets[last + 1]).includes(path[0]!)
    );
  }

  for (let slot = csr.offsets[last]!; slot < csr.offsets[last + 1]!; slot++) {
    const next = csr.targets[slot]!;

    if (visited[next] === 1) {
      continue;
    }

    visited[next] = 1;
    path.push(next);

    if (extend(search)) {
      return true;
    }

    path.pop();
    visited[next] = 0;
  }

  return false;
}

/** True when an unvisited vertex can no longer be left (two for a path: one may end it). */
function isDoomed(search: Search): boolean {
  const { visited, mustClose } = search;
  let stuck = 0;

  for (let vertex = 0; vertex < visited.length; vertex++) {
    stuck += Number(visited[vertex] === 0 && !hasExit(search, vertex));
  }

  return stuck > (mustClose ? 0 : 1);
}

function hasExit(search: Search, vertex: number): boolean {
  const { csr, visited, path, mustClose } = search;
  const start = mustClose ? path[0] : -1;

  for (let slot = csr.offsets[vertex]!; slot < csr.offsets[vertex + 1]!; slot++) {
    const next = csr.targets[slot]!;

    if (next === start || visited[next] === 0) {
      return true;
    }
  }

  return false;
}

function extend(search: Search): boolean {
  search.signal?.throwIfAborted();
  spend(search.budget);

  return !isDoomed(search) && step(search);
}

/** Backtracking, exponential in V. Returns a Hamiltonian path (or cycle) as indices. */
export interface Mode extends Limits, AbortOptions {
  readonly mustClose: boolean;
  readonly directed: boolean;
}

function hasDegrees(csr: Csr, vertexCount: number, minimum: number): boolean {
  const inDegree = new Uint32Array(vertexCount);

  for (const target of csr.targets) {
    inDegree[target]!++;
  }

  return inDegree.every(
    (degree, vertex) =>
      degree >= minimum && csr.offsets[vertex + 1]! - csr.offsets[vertex]! >= minimum,
  );
}

/** Cheap necessary conditions: degrees, connectivity and, when two-colourable, side balance. */
function isFeasible(csr: Csr, vertexCount: number, mode: Mode): boolean {
  const minimum = mode.directed ? 1 : 2;

  const degreesFit = !mode.mustClose || hasDegrees(csr, vertexCount, minimum);

  return degreesFit && (mode.directed || isBalanced(csr, vertexCount, mode.mustClose));
}

interface Colouring {
  readonly reached: number;
  readonly bipartite: boolean;
  readonly gap: number;
}

/** Breadth-first two-colouring from vertex 0 (undirected: arcs come in pairs). */
function colour(csr: Csr, vertexCount: number): Colouring {
  const side = new Int8Array(vertexCount).fill(-1);
  const queue = [0];
  const sizes = [1, 0];
  let bipartite = true;

  side[0] = 0;

  for (const vertex of queue) {
    for (let slot = csr.offsets[vertex]!; slot < csr.offsets[vertex + 1]!; slot++) {
      const next = csr.targets[slot]!;

      bipartite &&= side[next] !== side[vertex];

      if (side[next] !== -1) {
        continue;
      }

      side[next] = 1 - side[vertex]!;
      sizes[side[next]]!++;
      queue.push(next);
    }
  }

  return { reached: queue.length, bipartite, gap: Math.abs(sizes[0]! - sizes[1]!) };
}

/** Undirected: connected, and if bipartite the sides differ by at most one (zero for a cycle). */
function isBalanced(csr: Csr, vertexCount: number, mustClose: boolean): boolean {
  const { reached, bipartite, gap } = colour(csr, vertexCount);

  return reached === vertexCount && (!bipartite || gap <= (mustClose ? 0 : 1));
}

export function hamiltonian(csr: Csr, vertexCount: number, mode: Mode): number[] | undefined {
  const { mustClose, signal, maxSteps, deadline } = mode;

  if (vertexCount > 0 && !isFeasible(csr, vertexCount, mode)) {
    return undefined;
  }

  const budget: Budget = { steps: 0, maxSteps, deadline };

  const starts = mustClose ? [0] : Array.from({ length: vertexCount }, (_, vertex) => vertex);

  for (const start of starts.slice(0, vertexCount)) {
    const visited = new Uint8Array(vertexCount);

    visited[start] = 1;
    const search: Search = { csr, visited, path: [start], mustClose, signal, budget };

    if (extend(search)) {
      return search.path;
    }
  }

  return undefined;
}
