import { beforeEach, describe, expect, it, vi } from "vitest";

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import {
  runMemoryBenchmarkConfiguration,
  runMemoryBenchmarks,
  type MemoryBenchmarkConfiguration,
} from "../benchmarks/memoryBenchmark";

import {
  STRUCTURES,
  BENCHMARK_DISTRIBUTION,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "../benchmarks/benchmarkConfig";

vi.mock("node:child_process", () => ({
  execFileSync: vi.fn(),
}));

const mockedExecFileSync = vi.mocked(execFileSync);

describe("Memory benchmark", () => {
  const configuration: MemoryBenchmarkConfiguration = {
    size: 1_000,
    order: "random",
    distribution: "sparseRandom",
    seed: 2026,
    repetitions: 3,
    warmupRuns: 1,
  };

  beforeEach(() => {
    vi.resetAllMocks();

    mockedExecFileSync.mockReturnValue("500\n");
  });

  describe("runMemoryBenchmarkConfiguration", () => {
    it("should return one result for each structure", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      expect(results).toHaveLength(STRUCTURES.length);

      expect(results.map((result) => result.structure)).toEqual(
        STRUCTURES.map((structure) => structure.name),
      );
    });

    it("should preserve benchmark configuration", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result).toMatchObject(configuration);
      }
    });

    it("should report memory usage in bytes", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.unit).toBe("bytes");
      }
    });

    it("should report the correct instance count", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.instanceCount).toBe(100);
      }
    });

    it("should preserve all measured runs", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toEqual([500, 500, 500]);
      }
    });

    it("should calculate memory statistics", () => {
      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.statistics).toEqual({
          count: 3,
          mean: 500,
          median: 500,
          standardDeviation: 0,
          min: 500,
          max: 500,
          q1: 500,
          q3: 500,
          iqr: 0,
        });
      }
    });

    it("should calculate statistics from different measured runs", () => {
      for (const _structure of STRUCTURES) {
        for (const difference of [100, 200, 300]) {
          mockedExecFileSync.mockReturnValueOnce(JSON.stringify(difference));
        }
      }

      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toEqual([100, 200, 300]);
        expect(result.statistics.count).toBe(3);
        expect(result.statistics.mean).toBe(200);
        expect(result.statistics.median).toBe(200);
        expect(result.statistics.standardDeviation).toBe(100);
        expect(result.statistics.iqr).toBe(100);
      }
    });

    it("should launch one worker process for every measured run", () => {
      runMemoryBenchmarkConfiguration(configuration);

      expect(mockedExecFileSync).toHaveBeenCalledTimes(
        STRUCTURES.length * configuration.repetitions,
      );
    });

    it("should launch workers with the correct Node.js arguments", () => {
      runMemoryBenchmarkConfiguration(configuration);

      const workerPath = resolve(
        process.cwd(),
        "src",
        "benchmarks",
        "memoryWorker.ts",
      );

      expect(mockedExecFileSync).toHaveBeenNthCalledWith(
        1,
        process.execPath,
        ["--expose-gc", "--import", "tsx", workerPath, expect.any(String)],
        {
          encoding: "utf8",
        },
      );
    });

    it("should pass the correct configuration to every worker", () => {
      runMemoryBenchmarkConfiguration(configuration);

      STRUCTURES.forEach((structure, structureIndex) => {
        for (let i = 0; i < configuration.repetitions; i++) {
          const callIndex = structureIndex * configuration.repetitions + i;

          const args = mockedExecFileSync.mock.calls[callIndex][1];

          expect(Array.isArray(args)).toBe(true);

          const workerConfiguration = JSON.parse((args as string[])[4]);

          expect(workerConfiguration).toEqual({
            structure: structure.name,
            size: configuration.size,
            order: configuration.order,
            distribution: configuration.distribution,
            seed: configuration.seed,
            warmupRuns: configuration.warmupRuns,
          });
        }
      });
    });

    it("should delegate warm-up runs to each worker", () => {
      runMemoryBenchmarkConfiguration({
        ...configuration,
        warmupRuns: 2,
      });

      expect(mockedExecFileSync).toHaveBeenCalledTimes(
        STRUCTURES.length * configuration.repetitions,
      );

      for (const call of mockedExecFileSync.mock.calls) {
        const args = call[1] as string[];

        expect(JSON.parse(args[4]).warmupRuns).toBe(2);
      }
    });

    it("should allow disabling warm-up runs", () => {
      runMemoryBenchmarkConfiguration({
        ...configuration,
        warmupRuns: 0,
      });

      expect(mockedExecFileSync).toHaveBeenCalledTimes(
        STRUCTURES.length * configuration.repetitions,
      );

      for (const call of mockedExecFileSync.mock.calls) {
        const args = call[1] as string[];

        expect(JSON.parse(args[4]).warmupRuns).toBe(0);
      }
    });

    it("should preserve negative memory differences", () => {
      mockedExecFileSync.mockReturnValue("-500");

      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toEqual([-500, -500, -500]);
        expect(result.statistics.median).toBe(-500);
      }
    });

    it("should preserve zero memory differences", () => {
      mockedExecFileSync.mockReturnValue("0");

      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toEqual([0, 0, 0]);
        expect(result.statistics.median).toBe(0);
      }
    });

    it("should preserve fractional memory measurements", () => {
      mockedExecFileSync.mockReturnValue("500.25");

      const results = runMemoryBenchmarkConfiguration(configuration);

      for (const result of results) {
        expect(result.runs).toEqual([500.25, 500.25, 500.25]);
        expect(result.statistics.median).toBe(500.25);
      }
    });

    it.each(["null", '"500"', "{}", "[]", "true", "1e309"])(
      "should reject invalid worker results: %s",
      (output) => {
        mockedExecFileSync.mockReturnValue(output);

        expect(() => runMemoryBenchmarkConfiguration(configuration)).toThrow(
          "Memory worker returned an invalid result",
        );
      },
    );

    it("should reject malformed worker output", () => {
      mockedExecFileSync.mockReturnValue("invalid output");

      expect(() => runMemoryBenchmarkConfiguration(configuration)).toThrow(
        SyntaxError,
      );
    });

    it("should propagate worker execution errors", () => {
      mockedExecFileSync.mockImplementation(() => {
        throw new Error("Worker execution failed");
      });

      expect(() => runMemoryBenchmarkConfiguration(configuration)).toThrow(
        "Worker execution failed",
      );
    });

    it.each([0, 1, -1, 1.5, NaN, Infinity])(
      "should reject invalid repetition count: %s",
      (repetitions) => {
        expect(() =>
          runMemoryBenchmarkConfiguration({
            ...configuration,
            repetitions,
          }),
        ).toThrow(RangeError);

        expect(mockedExecFileSync).not.toHaveBeenCalled();
      },
    );

    it.each([-1, 1.5, NaN, Infinity])(
      "should reject invalid warm-up count: %s",
      (warmupRuns) => {
        expect(() =>
          runMemoryBenchmarkConfiguration({
            ...configuration,
            warmupRuns,
          }),
        ).toThrow(RangeError);

        expect(mockedExecFileSync).not.toHaveBeenCalled();
      },
    );

    it.each([0, -1, 1.5, NaN, Infinity])(
      "should reject invalid dataset size: %s",
      (size) => {
        expect(() =>
          runMemoryBenchmarkConfiguration({
            ...configuration,
            size,
          }),
        ).toThrow(RangeError);

        expect(mockedExecFileSync).not.toHaveBeenCalled();
      },
    );
  });

  describe("runMemoryBenchmarks", () => {
    it("should execute every size and order combination", () => {
      const sizes = [1_000, 10_000];
      const orders = ["random", "sorted"] as const;

      const results = runMemoryBenchmarks(sizes, orders);

      expect(results).toHaveLength(
        sizes.length * orders.length * STRUCTURES.length,
      );

      for (const size of sizes) {
        for (const order of orders) {
          const matching = results.filter(
            (result) => result.size === size && result.order === order,
          );

          expect(matching.map((result) => result.structure)).toEqual(
            STRUCTURES.map((structure) => structure.name),
          );
        }
      }

      expect(mockedExecFileSync).toHaveBeenCalledTimes(
        sizes.length *
          orders.length *
          STRUCTURES.length *
          BENCHMARK_REPETITIONS,
      );
    });

    it("should use configured benchmark parameters", () => {
      const results = runMemoryBenchmarks([1_000], ["random"]);

      for (const result of results) {
        expect(result.distribution).toBe(BENCHMARK_DISTRIBUTION);
        expect(result.seed).toBe(BENCHMARK_SEED);
        expect(result.repetitions).toBe(BENCHMARK_REPETITIONS);
        expect(result.warmupRuns).toBe(BENCHMARK_WARMUP_RUNS);
      }
    });

    it("should calculate instance counts for different dataset sizes", () => {
      const results = runMemoryBenchmarks(
        [1_000, 10_000, 50_000, 100_000],
        ["random"],
      );

      const expectedInstanceCounts = new Map([
        [1_000, 100],
        [10_000, 10],
        [50_000, 2],
        [100_000, 1],
      ]);

      for (const result of results) {
        expect(result.instanceCount).toBe(
          expectedInstanceCounts.get(result.size),
        );
      }
    });

    it("should return no results for an empty size list", () => {
      expect(runMemoryBenchmarks([])).toEqual([]);

      expect(mockedExecFileSync).not.toHaveBeenCalled();
    });

    it("should return no results for an empty order list", () => {
      expect(runMemoryBenchmarks([1_000], [])).toEqual([]);

      expect(mockedExecFileSync).not.toHaveBeenCalled();
    });
  });
});
