import { minimumCostAssignment } from 'graph-toolkit';

// Problem: give every worker a different job so that the total cost is as low as possible.
// Solution: the Hungarian algorithm on the cost matrix (rows are workers, columns are jobs).
const WORKERS = ['Ada', 'Bob', 'Cleo'];
const JOBS = ['paint', 'wire', 'plumb'];
const COSTS = [
  [9, 2, 7],
  [3, 6, 4],
  [5, 8, 1],
];

const nameAt = (names: readonly string[], index: number): string => names[index] ?? '?';

export interface Plan {
  readonly cost: number;
  readonly pairs: readonly string[];
}

export function assignWorkers(): Plan {
  const { assignment, cost } = minimumCostAssignment(COSTS);
  const pairs = assignment.map(
    (job, worker) => `${nameAt(WORKERS, worker)} -> ${nameAt(JOBS, job)}`,
  );

  return { cost, pairs };
}
