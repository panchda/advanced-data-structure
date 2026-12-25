import { describe, expect, it, vi } from "vitest";

import { InstrumentedAVLTree } from "../structures/instrumented/InstrumentedAVLTree";
import { InstrumentedSplayTree } from "../structures/instrumented/InstrumentedSplayTree";
import { InstrumentedHashTable } from "../structures/instrumented/InstrumentedHashTable";

import { createEmptyMetrics } from "../structures/instrumented/StructureMetrics";

import { runMetricsBenchmark } from "../benchmarks/metricsBenchmark";
import { generateBenchmarkSequences } from "../benchmarks/dataGenerator";
import type { BenchmarkSequences } from "../benchmarks/benchmarkRunner";

const sequences: BenchmarkSequences = {
  insertion: [5, 21, 37],
  successfulSearch: [5, 21, 37],
  unsuccessfulSearch: [53, 69, 85],
  deletion: [21, 5, 37],
};

describe("Metrics benchmark", () => {
  describe("structure lifecycle", () => {
    it("should create a separate structure for each operation", () => {
      const factory = vi.fn(() => new InstrumentedHashTable());

      runMetricsBenchmark(factory, sequences);

      expect(factory).toHaveBeenCalledTimes(4);
    });

    it("should collect metrics independently for each operation", () => {
      const result = runMetricsBenchmark(
        () => new InstrumentedHashTable(),
        sequences,
      );

      expect(result.insertion).toEqual({
        operationCount: 3,
        metrics: {
          ...createEmptyMetrics(),
          collisions: 2,
          chainVisits: 3,
        },
      });

      expect(result.successfulSearch).toEqual({
        operationCount: 3,
        metrics: {
          ...createEmptyMetrics(),
          chainVisits: 6,
        },
      });

      expect(result.unsuccessfulSearch).toEqual({
        operationCount: 3,
        metrics: {
          ...createEmptyMetrics(),
          chainVisits: 9,
        },
      });

      expect(result.deletion).toEqual({
        operationCount: 3,
        metrics: {
          ...createEmptyMetrics(),
          chainVisits: 5,
        },
      });
    });

    it("should isolate structural changes between Splay Tree scenarios", () => {
      const result = runMetricsBenchmark(() => new InstrumentedSplayTree(), {
        insertion: [10, 20, 30],
        successfulSearch: [10, 20, 30],
        unsuccessfulSearch: [5],
        deletion: [10, 20, 30],
      });

      expect(result.insertion.metrics.rotations).toBe(0);
      expect(result.successfulSearch.metrics.rotations).toBe(4);
      expect(result.unsuccessfulSearch.metrics.rotations).toBe(2);
      expect(result.deletion.metrics.rotations).toBe(2);

      expect(result.unsuccessfulSearch.operationCount).toBe(1);
    });
  });

  describe("reproducibility", () => {
    it.each([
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
    ])(
      "should return identical metrics for identical $name workloads",
      ({ create }) => {
        const generatedSequences = generateBenchmarkSequences(
          100,
          "random",
          "sparseRandom",
          "mixed",
          2026,
        );

        const first = runMetricsBenchmark(create, generatedSequences);

        const second = runMetricsBenchmark(create, generatedSequences);

        expect(first).toEqual(second);
      },
    );
  });

  describe("operation validation", () => {
    it("should throw when a successful search key is missing", () => {
      expect(() =>
        runMetricsBenchmark(() => new InstrumentedAVLTree(), {
          ...sequences,
          successfulSearch: [99],
        }),
      ).toThrow("Expected key 99 was not found");
    });

    it("should throw when an unsuccessful search key exists", () => {
      expect(() =>
        runMetricsBenchmark(() => new InstrumentedAVLTree(), {
          ...sequences,
          unsuccessfulSearch: [5],
        }),
      ).toThrow("Unexpected key 5 was found");
    });

    it("should throw when a deletion key is missing", () => {
      expect(() =>
        runMetricsBenchmark(() => new InstrumentedAVLTree(), {
          ...sequences,
          deletion: [99],
        }),
      ).toThrow("Expected key 99 was not deleted");
    });
  });
});
