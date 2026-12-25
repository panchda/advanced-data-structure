import { beforeAll, describe, expect, it } from "vitest";

import {
  runMetricsExperiments,
  type MetricsExperimentResult,
} from "../benchmarks/metricsExperiment";

import {
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEARCH_SCENARIO,
  BENCHMARK_SEED,
} from "../benchmarks/benchmarkConfig";

describe("Metrics experiment", () => {
  const sizes = [100, 200];
  const orders = ["random", "sorted"] as const;

  let results: MetricsExperimentResult[];

  beforeAll(() => {
    results = runMetricsExperiments(sizes, orders);
  });

  describe("configuration", () => {
    it("should execute all combinations of sizes, orders and structures", () => {
      const expected = sizes.flatMap((size) =>
        orders.flatMap((order) =>
          ["AVL Tree", "Splay Tree", "Hash Table"].map((structure) => [
            size,
            order,
            structure,
          ]),
        ),
      );

      expect(
        results.map((result) => [result.size, result.order, result.structure]),
      ).toEqual(expected);

      expect(results).toHaveLength(12);
    });

    it("should preserve the original benchmark configuration", () => {
      for (const result of results) {
        expect(result).toMatchObject({
          distribution: BENCHMARK_DISTRIBUTION,
          unsuccessfulSearchScenario: BENCHMARK_SEARCH_SCENARIO,
          seed: BENCHMARK_SEED,
        });
      }
    });
  });

  describe("results", () => {
    it("should return valid metrics for every operation", () => {
      for (const result of results) {
        expect(Object.keys(result.operations)).toHaveLength(4);

        for (const operation of Object.values(result.operations)) {
          expect(operation.operationCount).toBe(result.size);

          for (const value of Object.values(operation.metrics)) {
            expect(Number.isSafeInteger(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it("should preserve structure-specific metric behavior", () => {
      for (const result of results) {
        if (result.structure === "AVL Tree") {
          expect(result.operations.successfulSearch.metrics.rotations).toBe(0);

          expect(result.operations.unsuccessfulSearch.metrics.rotations).toBe(
            0,
          );
        }

        for (const operation of Object.values(result.operations)) {
          if (result.structure === "Hash Table") {
            expect(operation.metrics.rotations).toBe(0);
          } else {
            expect(operation.metrics.collisions).toBe(0);
            expect(operation.metrics.rehashes).toBe(0);
            expect(operation.metrics.rehashedNodes).toBe(0);
            expect(operation.metrics.chainVisits).toBe(0);
          }
        }
      }
    });
  });
});
