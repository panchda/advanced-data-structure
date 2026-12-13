import { STRUCTURES } from "./benchmarkConfig";
import type { DataStructure } from "../structures/DataStructure";

import {
  generateKeys,
  applyDataOrder,
  type DataOrder,
  type KeyDistribution,
} from "./dataGenerator";

import { measureMemory } from "./measureMemory";
import { getMemoryInstanceCount } from "./memoryBenchmarkConfig";

export interface MemoryWorkerConfiguration {
  structure: string;
  size: number;
  order: DataOrder;
  distribution: KeyDistribution;
  seed: number;
  warmupRuns: number;
}

export function runMemoryWorker(
  configuration: MemoryWorkerConfiguration,
): number {
  const structure = STRUCTURES.find(
    (item) => item.name === configuration.structure,
  );

  if (!structure) {
    throw new Error(`Unknown structure: ${configuration.structure}`);
  }

  if (
    !Number.isSafeInteger(configuration.warmupRuns) ||
    configuration.warmupRuns < 0
  ) {
    throw new RangeError("Warm-up runs must be a non-negative integer");
  }

  const instanceCount = getMemoryInstanceCount(configuration.size);

  const keys = generateKeys(
    configuration.size,
    configuration.distribution,
    configuration.seed,
  );

  const insertion = applyDataOrder(
    keys,
    configuration.order,
    configuration.seed + 1,
  );

  const createPopulatedStructure = (): DataStructure => {
    const instance = structure.create();

    for (const key of insertion) {
      instance.insert(key);
    }

    return instance;
  };

  // Warm up the structure implementation.
  for (let i = 0; i < configuration.warmupRuns; i++) {
    createPopulatedStructure();
  }

  // Allocate the reference container before measuring memory.
  const instances = new Array<DataStructure | null>(instanceCount).fill(null);

  const measurement = measureMemory(() => {
    for (let i = 0; i < instanceCount; i++) {
      instances[i] = createPopulatedStructure();
    }

    return instances;
  });

  // Estimate memory usage per populated structure.
  return measurement.difference / instanceCount;
}

if (require.main === module) {
  const argument = process.argv[2];

  if (!argument) {
    throw new Error("Memory worker configuration is required");
  }

  const configuration: MemoryWorkerConfiguration = JSON.parse(argument);

  const result = runMemoryWorker(configuration);

  console.log(JSON.stringify(result));
}
