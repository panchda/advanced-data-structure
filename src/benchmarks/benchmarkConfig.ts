import type { DataStructure } from "../structures/DataStructure";
import { AVLTree } from "../structures/avl/AVLTree";
import { SplayTree } from "../structures/splay/SplayTree";
import { HashTable } from "../structures/hash/HashTable";

import {
  DEFAULT_SEED,
  type DataOrder,
  type KeyDistribution,
  type UnsuccessfulSearchScenario,
} from "./dataGenerator";

import { DEFAULT_REPETITIONS, DEFAULT_WARMUP_RUNS } from "./repeatedBenchmark";

export interface StructureConfig {
  name: string;
  create: () => DataStructure;
}

export const STRUCTURES: readonly StructureConfig[] = [
  {
    name: "AVL Tree",
    create: () => new AVLTree(),
  },
  {
    name: "Splay Tree",
    create: () => new SplayTree(),
  },
  {
    name: "Hash Table",
    create: () => new HashTable(),
  },
];

export const BENCHMARK_SIZES = [1_000, 10_000, 50_000, 100_000] as const;

export const BENCHMARK_ORDERS: readonly DataOrder[] = [
  "random",
  "sorted",
  "partiallySorted",
];

export const BENCHMARK_DISTRIBUTION: KeyDistribution = "sparseRandom";

export const BENCHMARK_SEARCH_SCENARIO: UnsuccessfulSearchScenario = "mixed";

export const BENCHMARK_SEED = DEFAULT_SEED;
export const BENCHMARK_REPETITIONS = DEFAULT_REPETITIONS;
export const BENCHMARK_WARMUP_RUNS = DEFAULT_WARMUP_RUNS;

export const SEARCH_BENCHMARK_SIZES = BENCHMARK_SIZES;

export const SEARCH_BENCHMARK_ORDER: DataOrder = "random";

export const SEARCH_BENCHMARK_DISTRIBUTION: KeyDistribution = "sparseRandom";

export const SEARCH_BENCHMARK_SCENARIOS: readonly UnsuccessfulSearchScenario[] =
  ["belowMin", "withinRange", "aboveMax", "mixed"];
