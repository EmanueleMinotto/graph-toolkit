import type { AbortSignalLike, Graph } from '@graph-sdk/core';

export interface Order {
  readonly order: readonly number[];
  readonly cost: number;
}

/** Row-major `count × count` cheapest direct cost between vertex indices; `Infinity` if none. */
export function costMatrix(graph: Graph): Float64Array {
  const count = graph.vertexCount;
  const cost = new Float64Array(count * count).fill(Infinity);
  const relax = (row: number, column: number, weight: number): void => {
    cost[row * count + column] = Math.min(cost[row * count + column]!, weight);
  };

  for (const { source, target, weight } of graph.edges()) {
    const from = graph.indexOf(source);
    const to = graph.indexOf(target);

    if (from === to) {
      continue;
    }

    relax(from, to, weight);

    if (!graph.directed) {
      relax(to, from, weight);
    }
  }

  return cost;
}

/** True when every pair of distinct vertices has a finite cost. */
export const isComplete = (cost: Float64Array, count: number): boolean =>
  cost.every((value, index) => index % (count + 1) === 0 || Number.isFinite(value));

export function tourCost(cost: Float64Array, count: number, order: readonly number[]): number {
  return order.reduce(
    (sum, from, index) => sum + cost[from * count + order[(index + 1) % count]!]!,
    0,
  );
}

interface Table {
  readonly cost: Float64Array;
  /** Vertices other than the start: subsets are bit masks over indices `1..size`. */
  readonly size: number;
  /** `best[mask * size + last]`: cheapest path from the start through `mask`, ending at `last`. */
  readonly best: Float64Array;
  readonly parent: Int8Array;
}

function extend(table: Table, mask: number, last: number): void {
  const { cost, size, best, parent } = table;
  const here = best[mask * size + last]!;

  for (let next = 0; next < size; next++) {
    const slot = (mask | (1 << next)) * size + next;
    const total = here + cost[(last + 1) * (size + 1) + next + 1]!;

    if (!((mask & (1 << next)) === 0 && total < best[slot]!)) {
      continue;
    }

    best[slot] = total;
    parent[slot] = last;
  }
}

function pathTo(table: Table, full: number, last: number): number[] {
  const order: number[] = [];

  let mask = full;
  let at = last;

  while (at !== -1) {
    order.push(at + 1);
    const before = table.parent[mask * table.size + at]!;

    mask ^= 1 << at;
    at = before;
  }

  return [0, ...order.toReversed()];
}

function createTable(cost: Float64Array, size: number): Table {
  const slots = (1 << size) * size;
  const table: Table = {
    cost,
    size,
    best: new Float64Array(slots).fill(Infinity),
    parent: new Int8Array(slots).fill(-1),
  };

  for (let last = 0; last < size; last++) {
    table.best[(1 << last) * size + last] = cost[last + 1]!;
  }

  return table;
}

function solve(table: Table, signal: AbortSignalLike | undefined): void {
  for (let mask = 1; mask < 1 << table.size; mask++) {
    signal?.throwIfAborted();

    for (let last = 0; last < table.size; last++) {
      if ((mask & (1 << last)) !== 0) {
        extend(table, mask, last);
      }
    }
  }
}

function closeTour(table: Table): Order | undefined {
  const { cost, size, best } = table;
  const full = (1 << size) - 1;
  const totals = Array.from(
    { length: size },
    (_, last) => best[full * size + last]! + cost[(last + 1) * (size + 1)]!,
  );
  const total = Math.min(...totals);

  return total === Infinity
    ? undefined
    : { order: pathTo(table, full, totals.indexOf(total)), cost: total };
}

/** Held–Karp dynamic programme, $O(2^V \cdot V^2)$ time and $O(2^V \cdot V)$ space. */
export function heldKarp(
  cost: Float64Array,
  count: number,
  signal: AbortSignalLike | undefined,
): Order | undefined {
  const table = createTable(cost, count - 1);

  solve(table, signal);

  return closeTour(table);
}
