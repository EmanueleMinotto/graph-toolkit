/** Gains below this are rounding noise, so 2-opt always terminates. */
const EPSILON = 1e-12;

/** Greedy tour from vertex 0; ties go to the lowest index. Needs a complete graph. */
export function nearestNeighbour(cost: Float64Array, count: number): number[] {
  const tour = [0];
  const left = new Set(Array.from({ length: count - 1 }, (_, index) => index + 1));

  while (left.size > 0) {
    const from = tour.at(-1)! * count;
    const candidates = [...left];
    const next = candidates.reduce(
      (best, vertex) => (cost[from + vertex]! < cost[from + best]! ? vertex : best),
      candidates[0]!,
    );

    left.delete(next);
    tour.push(next);
  }

  return tour;
}

/** Cost saved by reversing `tour[first..last]` (symmetric costs only). */
function gain(
  cost: Float64Array,
  tour: readonly number[],
  segment: readonly [number, number],
): number {
  const [first, last] = segment;
  const count = tour.length;
  const [a, b, c, d] = [tour[first - 1]!, tour[first]!, tour[last]!, tour[(last + 1) % count]!];

  return cost[a * count + b]! + cost[c * count + d]! - cost[a * count + c]! - cost[b * count + d]!;
}

function improve(cost: Float64Array, tour: number[]): boolean {
  for (let first = 1; first < tour.length - 1; first++) {
    for (let last = first + 1; last < tour.length; last++) {
      if (gain(cost, tour, [first, last]) > EPSILON) {
        tour.splice(first, last - first + 1, ...tour.slice(first, last + 1).toReversed());

        return true;
      }
    }
  }

  return false;
}

/** 2-opt local search: reverses segments while that shortens the tour. $O(V^2)$ per pass. */
export function twoOpt(cost: Float64Array, tour: number[]): number[] {
  let improved = true;

  while (improved) {
    improved = improve(cost, tour);
  }

  return tour;
}
