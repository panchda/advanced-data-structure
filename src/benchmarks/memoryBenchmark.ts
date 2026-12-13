import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { type DataOrder, type KeyDistribution } from "./dataGenerator";

import {
  STRUCTURES,
  BENCHMARK_SIZES,
  BENCHMARK_ORDERS,
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "./benchmarkConfig";

import { getMemoryInstanceCount } from "./memoryBenchmarkConfig";

import type { MemoryWorkerConfiguration } from "./memoryWorker";

import { summarize, type StatisticsSummary } from "./statistics";

export interface MemoryBenchmarkConfiguration {
  size: number;
  order: DataOrder;
  distribution: KeyDistribution;
  seed: number;
  repetitions: number;
  warmupRuns: number;
}

export interface MemoryBenchmarkResult extends MemoryBenchmarkConfiguration {
  structure: string;
  instanceCount: number;
  unit: "bytes";
  statistics: StatisticsSummary;
  runs: number[];
}

const workerPath = resolve(
  process.cwd(),
  "src",
  "benchmarks",
  "memoryWorker.ts",
);

function executeMemoryWorker(configuration: MemoryWorkerConfiguration): number {
  const output = execFileSync(
    process.execPath,
    [
      "--expose-gc",
      "--import",
      "tsx",
      workerPath,
      JSON.stringify(configuration),
    ],
    {
      encoding: "utf8",
    },
  );

  const result: unknown = JSON.parse(output.trim());

  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("Memory worker returned an invalid result");
  }

  return result;
}

export function runMemoryBenchmarkConfiguration(
  configuration: MemoryBenchmarkConfiguration,
): MemoryBenchmarkResult[] {
  if (
    !Number.isSafeInteger(configuration.repetitions) ||
    configuration.repetitions < 2
  ) {
    throw new RangeError(
      "Repetitions must be an integer greater than or equal to 2",
    );
  }

  if (
    !Number.isSafeInteger(configuration.warmupRuns) ||
    configuration.warmupRuns < 0
  ) {
    throw new RangeError("Warm-up runs must be a non-negative integer");
  }

  const instanceCount = getMemoryInstanceCount(configuration.size);

  const results: MemoryBenchmarkResult[] = [];

  for (const structure of STRUCTURES) {
    console.log(
      `Measuring memory for ${structure.name}: ` +
        `n=${configuration.size}, ` +
        `order=${configuration.order}, ` +
        `distribution=${configuration.distribution}, ` +
        `instances=${instanceCount}`,
    );

    const workerConfiguration: MemoryWorkerConfiguration = {
      structure: structure.name,
      size: configuration.size,
      order: configuration.order,
      distribution: configuration.distribution,
      seed: configuration.seed,
      warmupRuns: configuration.warmupRuns,
    };

    const runs: number[] = [];

    for (let i = 0; i < configuration.repetitions; i++) {
      const measurement = executeMemoryWorker(workerConfiguration);

      runs.push(measurement);
    }

    results.push({
      ...configuration,
      structure: structure.name,
      instanceCount,
      unit: "bytes",
      statistics: summarize(runs),
      runs,
    });
  }

  return results;
}

export function runMemoryBenchmarks(
  sizes: readonly number[] = BENCHMARK_SIZES,
  orders: readonly DataOrder[] = BENCHMARK_ORDERS,
): MemoryBenchmarkResult[] {
  const results: MemoryBenchmarkResult[] = [];

  for (const size of sizes) {
    for (const order of orders) {
      results.push(
        ...runMemoryBenchmarkConfiguration({
          size,
          order,
          distribution: BENCHMARK_DISTRIBUTION,
          seed: BENCHMARK_SEED,
          repetitions: BENCHMARK_REPETITIONS,
          warmupRuns: BENCHMARK_WARMUP_RUNS,
        }),
      );
    }
  }

  return results;
}
