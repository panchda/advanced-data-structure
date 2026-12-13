import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import {
  runBenchmarkConfiguration,
  runExtendedBenchmarks,
  type BenchmarkConfiguration,
} from "../benchmarks/extendedBenchmark";

import {
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEARCH_SCENARIO,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "../benchmarks/benchmarkConfig";

describe("Extended benchmark", () => {
  const configuration: BenchmarkConfiguration = {
    size: 100,
    order: "random",
    distribution: "sparseRandom",
    unsuccessfulSearchScenario: "mixed",
    seed: 2026,
    repetitions: 3,
    warmupRuns: 1,
  };

  const operations = [
    "insertionTime",
    "successfulSearchTime",
    "unsuccessfulSearchTime",
    "deletionTime",
  ] as const;

  const structureNames = ["AVL Tree", "Splay Tree", "Hash Table"];

  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("runBenchmarkConfiguration", () => {
    it("should return one result for each structure", () => {
      const results = runBenchmarkConfiguration(configuration);

      expect(results).toHaveLength(3);

      expect(results.map((result) => result.structure)).toEqual(structureNames);
    });

    it("should preserve benchmark configuration", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result).toMatchObject(configuration);
      }
    });

    it("should report execution time in milliseconds", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.unit).toBe("ms");
      }
    });

    it("should preserve all measured runs", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toHaveLength(configuration.repetitions);

        for (const run of result.runs) {
          for (const operation of operations) {
            expect(Number.isFinite(run[operation])).toBe(true);
            expect(run[operation]).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it("should calculate statistics for every operation", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        for (const operation of operations) {
          const statistics = result.statistics[operation];

          expect(statistics.count).toBe(configuration.repetitions);

          for (const value of Object.values(statistics)) {
            expect(Number.isFinite(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it("should preserve consistent median values", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        for (const operation of operations) {
          expect(result.median[operation]).toBe(
            result.statistics[operation].median,
          );
        }
      }
    });

    it("should preserve consistent dispersion statistics", () => {
      const results = runBenchmarkConfiguration(configuration);

      for (const result of results) {
        for (const operation of operations) {
          const statistics = result.statistics[operation];

          expect(statistics.min).toBeLessThanOrEqual(statistics.q1);

          expect(statistics.q1).toBeLessThanOrEqual(statistics.median);

          expect(statistics.median).toBeLessThanOrEqual(statistics.q3);

          expect(statistics.q3).toBeLessThanOrEqual(statistics.max);

          expect(statistics.iqr).toBeCloseTo(statistics.q3 - statistics.q1);
        }
      }
    });

    it("should reject invalid repetition counts", () => {
      expect(() =>
        runBenchmarkConfiguration({
          ...configuration,
          repetitions: 1,
        }),
      ).toThrow(RangeError);
    });

    it("should reject invalid dataset sizes", () => {
      expect(() =>
        runBenchmarkConfiguration({
          ...configuration,
          size: -1,
        }),
      ).toThrow(RangeError);
    });
  });

  describe("runExtendedBenchmarks", () => {
    it("should execute every size and order combination", () => {
      const sizes = [100, 200];
      const orders = ["random", "sorted", "partiallySorted"] as const;

      const results = runExtendedBenchmarks(sizes, orders);

      expect(results).toHaveLength(
        sizes.length * orders.length * structureNames.length,
      );

      for (const size of sizes) {
        for (const order of orders) {
          const matchingResults = results.filter(
            (result) => result.size === size && result.order === order,
          );

          expect(matchingResults).toHaveLength(3);

          expect(matchingResults.map((result) => result.structure)).toEqual(
            structureNames,
          );
        }
      }
    });

    it("should use the configured benchmark parameters", () => {
      const results = runExtendedBenchmarks([100], ["random"]);

      for (const result of results) {
        expect(result).toMatchObject({
          distribution: BENCHMARK_DISTRIBUTION,
          unsuccessfulSearchScenario: BENCHMARK_SEARCH_SCENARIO,
          seed: BENCHMARK_SEED,
          repetitions: BENCHMARK_REPETITIONS,
          warmupRuns: BENCHMARK_WARMUP_RUNS,
        });

        expect(result.runs).toHaveLength(BENCHMARK_REPETITIONS);
      }
    });

    it("should return no results for an empty size list", () => {
      expect(runExtendedBenchmarks([], ["random"])).toEqual([]);
    });

    it("should return no results for an empty order list", () => {
      expect(runExtendedBenchmarks([100], [])).toEqual([]);
    });
  });
});
