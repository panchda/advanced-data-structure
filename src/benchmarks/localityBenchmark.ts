import type { DataStructure } from "../structures/DataStructure";
import type { LocalitySequences } from "./localityDataGenerator";
import { measureTime } from "./measureTime";
import { summarize, type StatisticsSummary } from "./statistics";
import { DEFAULT_REPETITIONS, DEFAULT_WARMUP_RUNS } from "./repeatedBenchmark";

export type LocalityScenario = "repeatedSearch" | "distinctSearch";

export interface LocalityRun {
  repeatedSearch: number[];
  distinctSearch: number[];
}

export interface LocalityScenarioStatistics {
  rounds: StatisticsSummary[];
  total: StatisticsSummary;
}

export interface LocalityBenchmarkResult {
  statistics: Record<LocalityScenario, LocalityScenarioStatistics>;
  runs: LocalityRun[];
}

function measureSearchRounds(
  createStructure: () => DataStructure,
  insertion: readonly number[],
  searchRounds: readonly (readonly number[])[],
): number[] {
  const structure = createStructure();

  // Populate the structure outside the measured operation.
  for (const key of insertion) {
    structure.insert(key);
  }

  // Preserve the structure between consecutive search rounds.
  return searchRounds.map((round) =>
    measureTime(() => {
      for (const key of round) {
        if (!structure.search(key)) {
          throw new Error(`Expected key ${key} was not found`);
        }
      }
    }),
  );
}

function summarizeScenario(
  runs: readonly LocalityRun[],
  scenario: LocalityScenario,
  roundCount: number,
): LocalityScenarioStatistics {
  const rounds = Array.from({ length: roundCount }, (_, round) =>
    summarize(runs.map((run) => run[scenario][round])),
  );

  const total = summarize(
    runs.map((run) =>
      run[scenario].reduce((sum, duration) => sum + duration, 0),
    ),
  );

  return {
    rounds,
    total,
  };
}

export function runLocalityBenchmark(
  createStructure: () => DataStructure,
  sequences: LocalitySequences,
  repetitions = DEFAULT_REPETITIONS,
  warmupRuns = DEFAULT_WARMUP_RUNS,
): LocalityBenchmarkResult {
  if (!Number.isSafeInteger(repetitions) || repetitions < 2) {
    throw new RangeError(
      "Repetitions must be an integer greater than or equal to 2",
    );
  }

  if (!Number.isSafeInteger(warmupRuns) || warmupRuns < 0) {
    throw new RangeError("Warm-up runs must be a non-negative integer");
  }

  const roundCount = sequences.repeatedSearch.length;
  const roundSize = sequences.repeatedSearch[0]?.length ?? 0;

  if (
    roundCount < 2 ||
    roundSize === 0 ||
    sequences.distinctSearch.length !== roundCount ||
    [...sequences.repeatedSearch, ...sequences.distinctSearch].some(
      (round) => round.length !== roundSize,
    )
  ) {
    throw new RangeError("Invalid locality search sequences");
  }

  const runScenarios = (index: number): LocalityRun => {
    // Alternate scenario execution order between repetitions.
    const order: LocalityScenario[] =
      index % 2 === 0
        ? ["repeatedSearch", "distinctSearch"]
        : ["distinctSearch", "repeatedSearch"];

    const result: LocalityRun = {
      repeatedSearch: [],
      distinctSearch: [],
    };

    for (const scenario of order) {
      result[scenario] = measureSearchRounds(
        createStructure,
        sequences.insertion,
        sequences[scenario],
      );
    }

    return result;
  };

  // Warm-up runs are excluded from the final results.
  for (let i = 0; i < warmupRuns; i++) {
    runScenarios(i);
  }

  const runs: LocalityRun[] = [];

  for (let i = 0; i < repetitions; i++) {
    runs.push(runScenarios(i));
  }

  return {
    statistics: {
      repeatedSearch: summarizeScenario(runs, "repeatedSearch", roundCount),
      distinctSearch: summarizeScenario(runs, "distinctSearch", roundCount),
    },
    runs,
  };
}
