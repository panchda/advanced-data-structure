import { type UnsuccessfulSearchScenario } from "./dataGenerator";

import {
  runBenchmarkConfiguration,
  type BenchmarkConfiguration,
  type ExtendedBenchmarkResult,
} from "./extendedBenchmark";

import {
  SEARCH_BENCHMARK_SIZES,
  SEARCH_BENCHMARK_ORDER,
  SEARCH_BENCHMARK_DISTRIBUTION,
  SEARCH_BENCHMARK_SCENARIOS,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "./benchmarkConfig";

export function runSearchScenarioBenchmarks(
  sizes: readonly number[] = SEARCH_BENCHMARK_SIZES,
  scenarios: readonly UnsuccessfulSearchScenario[] = SEARCH_BENCHMARK_SCENARIOS,
): ExtendedBenchmarkResult[] {
  const results: ExtendedBenchmarkResult[] = [];

  for (const size of sizes) {
    for (const scenario of scenarios) {
      const configuration: BenchmarkConfiguration = {
        size,
        order: SEARCH_BENCHMARK_ORDER,
        distribution: SEARCH_BENCHMARK_DISTRIBUTION,
        unsuccessfulSearchScenario: scenario,
        seed: BENCHMARK_SEED,
        repetitions: BENCHMARK_REPETITIONS,
        warmupRuns: BENCHMARK_WARMUP_RUNS,
      };

      results.push(...runBenchmarkConfiguration(configuration));
    }
  }

  return results;
}
