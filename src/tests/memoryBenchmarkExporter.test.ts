import { afterEach, describe, expect, it } from "vitest";

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";

import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createMemorySummaryCsv,
  createMemoryRunsCsv,
  exportMemoryBenchmarkResults,
} from "../benchmarks/memoryBenchmarkExporter";

import type { runMemoryBenchmarks } from "../benchmarks/memoryBenchmark";

import { summarize } from "../benchmarks/statistics";

type MemoryBenchmarkResult = ReturnType<typeof runMemoryBenchmarks>[number];

const runs = [1000, 2000, 3000];

const result: MemoryBenchmarkResult = {
  structure: "AVL Tree",
  size: 1000,
  order: "random",
  distribution: "sparseRandom",
  seed: 2026,
  repetitions: 3,
  warmupRuns: 1,
  instanceCount: 100,
  unit: "bytes",
  statistics: summarize(runs),
  runs,
};

describe("Memory benchmark exporter", () => {
  const temporaryDirectories: string[] = [];

  function createTemporaryDirectory(): string {
    const directory = mkdtempSync(join(tmpdir(), "memory-benchmark-"));

    temporaryDirectories.push(directory);

    return directory;
  }

  afterEach(() => {
    for (const directory of temporaryDirectories) {
      rmSync(directory, {
        recursive: true,
        force: true,
      });
    }

    temporaryDirectories.length = 0;
  });

  describe("createMemorySummaryCsv", () => {
    it("should include all required column headers", () => {
      const csv = createMemorySummaryCsv([result]);

      expect(csv.split("\n")[0]).toBe(
        "structure,size,order,distribution,seed," +
          "repetitions,warmupRuns,instanceCount,unit,count,mean," +
          "median,standardDeviation,min,max,q1,q3,iqr",
      );
    });

    it("should create one row per benchmark result", () => {
      const csv = createMemorySummaryCsv([result]);

      expect(csv.trim().split("\n")).toHaveLength(2);
    });

    it("should preserve benchmark configuration", () => {
      const csv = createMemorySummaryCsv([result]);

      expect(csv).toContain(
        "AVL Tree,1000,random,sparseRandom,2026,3,1,100,bytes",
      );
    });

    it("should preserve statistical values", () => {
      const csv = createMemorySummaryCsv([result]);

      const values = csv.trim().split("\n")[1].split(",");

      expect(values.slice(9).map(Number)).toEqual([
        result.statistics.count,
        result.statistics.mean,
        result.statistics.median,
        result.statistics.standardDeviation,
        result.statistics.min,
        result.statistics.max,
        result.statistics.q1,
        result.statistics.q3,
        result.statistics.iqr,
      ]);
    });

    it("should support multiple benchmark results", () => {
      const csv = createMemorySummaryCsv([
        result,
        {
          ...result,
          structure: "Hash Table",
        },
      ]);

      expect(csv.trim().split("\n")).toHaveLength(3);
      expect(csv).toContain("Hash Table");
    });

    it("should return only headers for empty results", () => {
      const csv = createMemorySummaryCsv([]);

      expect(csv.trim().split("\n")).toHaveLength(1);
    });

    it("should escape commas and quotes in CSV values", () => {
      const csv = createMemorySummaryCsv([
        {
          ...result,
          structure: 'Structure, "test"',
        },
      ]);

      expect(csv).toContain('"Structure, ""test"""');
    });

    it("should preserve instance counts for different dataset sizes", () => {
      const csv = createMemorySummaryCsv([
        result,
        {
          ...result,
          size: 10_000,
          instanceCount: 10,
        },
        {
          ...result,
          size: 100_000,
          instanceCount: 1,
        },
      ]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[7]))).toEqual([
        100, 10, 1,
      ]);
    });

    it("should preserve fractional memory statistics", () => {
      const measurements = [56002.48, 56594.4, 56474];

      const statistics = summarize(measurements);

      const csv = createMemorySummaryCsv([
        {
          ...result,
          runs: measurements,
          statistics,
        },
      ]);

      const values = csv.trim().split("\n")[1].split(",");

      expect(Number(values[10])).toBe(statistics.mean);
      expect(Number(values[11])).toBe(statistics.median);
    });
  });

  describe("createMemoryRunsCsv", () => {
    it("should include all required column headers", () => {
      const csv = createMemoryRunsCsv([result]);

      expect(csv.split("\n")[0]).toBe(
        "structure,size,order,distribution,seed," +
          "repetitions,warmupRuns,instanceCount,unit,run,memoryDifference",
      );
    });

    it("should create one row per repetition", () => {
      const csv = createMemoryRunsCsv([result]);

      expect(csv.trim().split("\n")).toHaveLength(4);
    });

    it("should number repetitions starting from one", () => {
      const csv = createMemoryRunsCsv([result]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[9]))).toEqual([1, 2, 3]);
    });

    it("should preserve raw memory measurements", () => {
      const csv = createMemoryRunsCsv([result]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[10]))).toEqual(runs);
    });

    it("should preserve negative and zero memory differences", () => {
      const measurements = [-100, 0, 100];

      const csv = createMemoryRunsCsv([
        {
          ...result,
          runs: measurements,
          statistics: summarize(measurements),
        },
      ]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[10]))).toEqual(
        measurements,
      );
    });

    it("should return only headers for empty results", () => {
      const csv = createMemoryRunsCsv([]);

      expect(csv.trim().split("\n")).toHaveLength(1);
    });

    it("should preserve instance count for every repetition", () => {
      const csv = createMemoryRunsCsv([result]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[7]))).toEqual([
        100, 100, 100,
      ]);
    });

    it("should preserve fractional memory measurements", () => {
      const measurements = [56002.48, 56594.4, 56474];

      const csv = createMemoryRunsCsv([
        {
          ...result,
          runs: measurements,
          statistics: summarize(measurements),
        },
      ]);

      const rows = csv.trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[10]))).toEqual(
        measurements,
      );
    });
  });

  describe("exportMemoryBenchmarkResults", () => {
    it("should create the output directory and all files", () => {
      const directory = join(createTemporaryDirectory(), "results");

      exportMemoryBenchmarkResults([result], directory);

      expect(existsSync(join(directory, "memory-results.json"))).toBe(true);

      expect(existsSync(join(directory, "memory-summary.csv"))).toBe(true);

      expect(existsSync(join(directory, "memory-runs.csv"))).toBe(true);
    });

    it("should preserve complete results in JSON", () => {
      const directory = createTemporaryDirectory();

      exportMemoryBenchmarkResults([result], directory);

      const content = readFileSync(
        join(directory, "memory-results.json"),
        "utf8",
      );

      expect(JSON.parse(content)).toEqual([result]);
    });

    it("should export correct summary CSV content", () => {
      const directory = createTemporaryDirectory();

      exportMemoryBenchmarkResults([result], directory);

      const content = readFileSync(
        join(directory, "memory-summary.csv"),
        "utf8",
      );

      expect(content).toBe(createMemorySummaryCsv([result]));
    });

    it("should export correct raw runs CSV content", () => {
      const directory = createTemporaryDirectory();

      exportMemoryBenchmarkResults([result], directory);

      const content = readFileSync(join(directory, "memory-runs.csv"), "utf8");

      expect(content).toBe(createMemoryRunsCsv([result]));
    });

    it("should overwrite previous results", () => {
      const directory = createTemporaryDirectory();

      exportMemoryBenchmarkResults([result], directory);

      const updatedResult = {
        ...result,
        structure: "Hash Table",
      };

      exportMemoryBenchmarkResults([updatedResult], directory);

      const content = readFileSync(
        join(directory, "memory-results.json"),
        "utf8",
      );

      expect(JSON.parse(content)).toEqual([updatedResult]);
    });
  });
});
