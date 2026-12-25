import { InstrumentedAVLTree } from "../structures/instrumented/InstrumentedAVLTree";
import { InstrumentedSplayTree } from "../structures/instrumented/InstrumentedSplayTree";
import { InstrumentedHashTable } from "../structures/instrumented/InstrumentedHashTable";

import type { InstrumentedDataStructure } from "../structures/instrumented/StructureMetrics";

import {
  generateBenchmarkSequences,
  type DataOrder,
  type KeyDistribution,
  type UnsuccessfulSearchScenario,
} from "./dataGenerator";

import {
  BENCHMARK_SIZES,
  BENCHMARK_ORDERS,
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEARCH_SCENARIO,
  BENCHMARK_SEED,
} from "./benchmarkConfig";

import {
  runMetricsBenchmark,
  type MetricsBenchmarkResult,
} from "./metricsBenchmark";

export interface InstrumentedStructureConfig {
  name: string;
  create: () => InstrumentedDataStructure;
}

export const INSTRUMENTED_STRUCTURES: readonly InstrumentedStructureConfig[] = [
  {
    name: "AVL Tree",
    create: () => new InstrumentedAVLTree(),
  },
  {
    name: "Splay Tree",
    create: () => new InstrumentedSplayTree(),
  },
  {
    name: "Hash Table",
    create: () => new InstrumentedHashTable(),
  },
];

export interface MetricsExperimentResult {
  structure: string;
  size: number;
  order: DataOrder;
  distribution: KeyDistribution;
  unsuccessfulSearchScenario: UnsuccessfulSearchScenario;
  seed: number;
  operations: MetricsBenchmarkResult;
}

export function runMetricsExperiments(
  sizes: readonly number[] = BENCHMARK_SIZES,
  orders: readonly DataOrder[] = BENCHMARK_ORDERS,
): MetricsExperimentResult[] {
  const results: MetricsExperimentResult[] = [];

  for (const size of sizes) {
    for (const order of orders) {
      const sequences = generateBenchmarkSequences(
        size,
        order,
        BENCHMARK_DISTRIBUTION,
        BENCHMARK_SEARCH_SCENARIO,
        BENCHMARK_SEED,
      );

      for (const structure of INSTRUMENTED_STRUCTURES) {
        console.log(
          `Collecting metrics for ${structure.name}: ` +
            `n=${size}, order=${order}`,
        );

        const operations = runMetricsBenchmark(structure.create, sequences);

        results.push({
          structure: structure.name,
          size,
          order,
          distribution: BENCHMARK_DISTRIBUTION,
          unsuccessfulSearchScenario: BENCHMARK_SEARCH_SCENARIO,
          seed: BENCHMARK_SEED,
          operations,
        });
      }
    }
  }

  return results;
}
