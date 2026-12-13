import type { DataStructure } from "../structures/DataStructure";
import {
  runBenchmark,
  type BenchmarkResult,
  type BenchmarkSequences,
} from "./benchmarkRunner";
import { summarize, type StatisticsSummary } from "./statistics";

export const DEFAULT_REPETITIONS = 10;
export const DEFAULT_WARMUP_RUNS = 1;

export type BenchmarkStatistics = {
  [Operation in keyof BenchmarkResult]: StatisticsSummary;
};

export interface RepeatedBenchmarkResult {
  median: BenchmarkResult;
  statistics: BenchmarkStatistics;
  runs: BenchmarkResult[];
}

export function runRepeatedBenchmark(
  createStructure: () => DataStructure,
  sequences: BenchmarkSequences,
  repetitions = DEFAULT_REPETITIONS,
  warmupRuns = DEFAULT_WARMUP_RUNS,
): RepeatedBenchmarkResult {
  if (!Number.isSafeInteger(repetitions) || repetitions < 2) {
    throw new RangeError(
      "Repetitions must be an integer greater than or equal to 2",
    );
  }

  if (!Number.isSafeInteger(warmupRuns) || warmupRuns < 0) {
    throw new RangeError("Warm-up runs must be a non-negative integer");
  }

  // Warm-up runs are excluded from the measured results.
  for (let i = 0; i < warmupRuns; i++) {
    runBenchmark(createStructure, sequences);
  }

  const runs: BenchmarkResult[] = [];

  // Each measured run uses fresh data structures.
  for (let i = 0; i < repetitions; i++) {
    runs.push(runBenchmark(createStructure, sequences));
  }

  const statistics: BenchmarkStatistics = {
    insertionTime: summarize(runs.map((run) => run.insertionTime)),
    successfulSearchTime: summarize(
      runs.map((run) => run.successfulSearchTime),
    ),
    unsuccessfulSearchTime: summarize(
      runs.map((run) => run.unsuccessfulSearchTime),
    ),
    deletionTime: summarize(runs.map((run) => run.deletionTime)),
  };

  return {
    median: {
      insertionTime: statistics.insertionTime.median,
      successfulSearchTime: statistics.successfulSearchTime.median,
      unsuccessfulSearchTime: statistics.unsuccessfulSearchTime.median,
      deletionTime: statistics.deletionTime.median,
    },
    statistics,
    runs,
  };
}
