import { AVLTree } from "../structures/avl/AVLTree";
import { SplayTree } from "../structures/splay/SplayTree";

import {
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
  type StructureConfig,
} from "./benchmarkConfig";

import { generateLocalitySequences } from "./localityDataGenerator";

import {
  runLocalityBenchmark,
  type LocalityBenchmarkResult,
} from "./localityBenchmark";

export interface LocalityExperimentConfig {
  sizes: readonly number[];
  hotKeyCount: number;
  rounds: number;
  seed: number;
  repetitions: number;
  warmupRuns: number;
}

export const DEFAULT_LOCALITY_CONFIG: LocalityExperimentConfig = {
  sizes: [10_000, 50_000, 100_000],
  hotKeyCount: 1_000,
  rounds: 10,
  seed: BENCHMARK_SEED,
  repetitions: BENCHMARK_REPETITIONS,
  warmupRuns: BENCHMARK_WARMUP_RUNS,
};

export const LOCALITY_STRUCTURES: readonly StructureConfig[] = [
  {
    name: "AVL Tree",
    create: () => new AVLTree(),
  },
  {
    name: "Splay Tree",
    create: () => new SplayTree(),
  },
];

export interface LocalityExperimentResult extends LocalityBenchmarkResult {
  structure: string;
  size: number;
  hotKeyCount: number;
  rounds: number;
  seed: number;
  repetitions: number;
  warmupRuns: number;
  order: "random";
  distribution: "sparseRandom";
  unit: "ms";
}

export function runLocalityExperiments(
  config: LocalityExperimentConfig = DEFAULT_LOCALITY_CONFIG,
): LocalityExperimentResult[] {
  const results: LocalityExperimentResult[] = [];

  for (const size of config.sizes) {
    const sequences = generateLocalitySequences(
      size,
      config.hotKeyCount,
      config.rounds,
      config.seed,
    );

    for (const structure of LOCALITY_STRUCTURES) {
      console.log(
        `Running ${structure.name}: ` +
          `n=${size}, ` +
          `hotKeys=${config.hotKeyCount}, ` +
          `rounds=${config.rounds}`,
      );

      const result = runLocalityBenchmark(
        structure.create,
        sequences,
        config.repetitions,
        config.warmupRuns,
      );

      results.push({
        structure: structure.name,
        size,
        hotKeyCount: config.hotKeyCount,
        rounds: config.rounds,
        seed: config.seed,
        repetitions: config.repetitions,
        warmupRuns: config.warmupRuns,
        order: "random",
        distribution: "sparseRandom",
        unit: "ms",
        ...result,
      });
    }
  }

  return results;
}
