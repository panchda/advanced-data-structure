import type {
  InstrumentedDataStructure,
  StructureMetrics,
} from "../structures/instrumented/StructureMetrics";

import type { BenchmarkSequences } from "./benchmarkRunner";

export type MetricsOperation = keyof BenchmarkSequences;

export interface OperationMetricsResult {
  operationCount: number;
  metrics: StructureMetrics;
}

export type MetricsBenchmarkResult = Record<
  MetricsOperation,
  OperationMetricsResult
>;

function collectMetrics(
  createStructure: () => InstrumentedDataStructure,
  preparation: readonly number[],
  keys: readonly number[],
  operation: (structure: InstrumentedDataStructure, key: number) => void,
): OperationMetricsResult {
  const structure = createStructure();

  // Prepare the structure before collecting metrics.
  for (const key of preparation) {
    structure.insert(key);
  }

  // Exclude metrics collected during preparation.
  structure.resetMetrics();

  for (const key of keys) {
    operation(structure, key);
  }

  return {
    operationCount: keys.length,
    metrics: structure.getMetrics(),
  };
}

export function runMetricsBenchmark(
  createStructure: () => InstrumentedDataStructure,
  sequences: BenchmarkSequences,
): MetricsBenchmarkResult {
  return {
    // Scenario 1: insertion into an empty structure.
    insertion: collectMetrics(
      createStructure,
      [],
      sequences.insertion,
      (structure, key) => {
        structure.insert(key);
      },
    ),

    // Scenario 2: successful search.
    successfulSearch: collectMetrics(
      createStructure,
      sequences.insertion,
      sequences.successfulSearch,
      (structure, key) => {
        if (!structure.search(key)) {
          throw new Error(`Expected key ${key} was not found`);
        }
      },
    ),

    // Scenario 3: unsuccessful search.
    unsuccessfulSearch: collectMetrics(
      createStructure,
      sequences.insertion,
      sequences.unsuccessfulSearch,
      (structure, key) => {
        if (structure.search(key)) {
          throw new Error(`Unexpected key ${key} was found`);
        }
      },
    ),

    // Scenario 4: deletion.
    deletion: collectMetrics(
      createStructure,
      sequences.insertion,
      sequences.deletion,
      (structure, key) => {
        if (!structure.delete(key)) {
          throw new Error(`Expected key ${key} was not deleted`);
        }
      },
    ),
  };
}
