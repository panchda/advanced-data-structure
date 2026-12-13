import {
  generateBenchmarkSequences,
  type DataOrder,
  type KeyDistribution,
  type UnsuccessfulSearchScenario,
} from "./dataGenerator";

import {
  runRepeatedBenchmark,
  type RepeatedBenchmarkResult,
} from "./repeatedBenchmark";

import {
  STRUCTURES,
  BENCHMARK_SIZES,
  BENCHMARK_ORDERS,
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEARCH_SCENARIO,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "./benchmarkConfig";

export interface BenchmarkConfiguration {
  size: number;
  order: DataOrder;
  distribution: KeyDistribution;
  unsuccessfulSearchScenario: UnsuccessfulSearchScenario;
  seed: number;
  repetitions: number;
  warmupRuns: number;
}

export interface ExtendedBenchmarkResult extends BenchmarkConfiguration {
  structure: string;
  unit: "ms";
  median: RepeatedBenchmarkResult["median"];
  statistics: RepeatedBenchmarkResult["statistics"];
  runs: RepeatedBenchmarkResult["runs"];
}

export function runBenchmarkConfiguration(
  configuration: BenchmarkConfiguration,
): ExtendedBenchmarkResult[] {
  const sequences = generateBenchmarkSequences(
    configuration.size,
    configuration.order,
    configuration.distribution,
    configuration.unsuccessfulSearchScenario,
    configuration.seed,
  );

  const results: ExtendedBenchmarkResult[] = [];

  for (const structure of STRUCTURES) {
    console.log(
      `Running ${structure.name}: ` +
        `n=${configuration.size}, ` +
        `order=${configuration.order}, ` +
        `distribution=${configuration.distribution}, ` +
        `search=${configuration.unsuccessfulSearchScenario}`,
    );

    const result = runRepeatedBenchmark(
      structure.create,
      sequences,
      configuration.repetitions,
      configuration.warmupRuns,
    );

    results.push({
      ...configuration,
      structure: structure.name,
      unit: "ms",
      median: result.median,
      statistics: result.statistics,
      runs: result.runs,
    });
  }

  return results;
}

export function runExtendedBenchmarks(
  sizes: readonly number[] = BENCHMARK_SIZES,
  orders: readonly DataOrder[] = BENCHMARK_ORDERS,
): ExtendedBenchmarkResult[] {
  const results: ExtendedBenchmarkResult[] = [];

  for (const size of sizes) {
    for (const order of orders) {
      const configuration: BenchmarkConfiguration = {
        size,
        order,
        distribution: BENCHMARK_DISTRIBUTION,
        unsuccessfulSearchScenario: BENCHMARK_SEARCH_SCENARIO,
        seed: BENCHMARK_SEED,
        repetitions: BENCHMARK_REPETITIONS,
        warmupRuns: BENCHMARK_WARMUP_RUNS,
      };

      results.push(...runBenchmarkConfiguration(configuration));
    }
  }

  return results;
}
