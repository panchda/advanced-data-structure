import { describe, expect, it, afterEach } from "vitest";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createSummaryCsv,
  createRunsCsv,
  exportBenchmarkResults,
} from "../benchmarks/benchmarkExporter";

import type { ExtendedBenchmarkResult } from "../benchmarks/extendedBenchmark";
import { summarize } from "../benchmarks/statistics";

const statistics = summarize([1, 2, 3]);

const result: ExtendedBenchmarkResult = {
  structure: "AVL Tree",
  size: 1000,
  order: "random",
  distribution: "sparseRandom",
  unsuccessfulSearchScenario: "mixed",
  seed: 2026,
  repetitions: 3,
  warmupRuns: 1,
  unit: "ms",

  median: {
    insertionTime: 2,
    successfulSearchTime: 2,
    unsuccessfulSearchTime: 2,
    deletionTime: 2,
  },

  statistics: {
    insertionTime: statistics,
    successfulSearchTime: statistics,
    unsuccessfulSearchTime: statistics,
    deletionTime: statistics,
  },

  runs: [1, 2, 3].map((time) => ({
    insertionTime: time,
    successfulSearchTime: time,
    unsuccessfulSearchTime: time,
    deletionTime: time,
  })),
};

describe("Benchmark exporter", () => {
  const temporaryDirectories: string[] = [];

  function createTemporaryDirectory(): string {
    const directory = mkdtempSync(join(tmpdir(), "benchmark-export-"));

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

  describe("createSummaryCsv", () => {
    it("should include all required column headers", () => {
      const [header] = createSummaryCsv([result]).trim().split("\n");

      expect(header.split(",")).toEqual([
        "structure",
        "size",
        "order",
        "distribution",
        "unsuccessfulSearchScenario",
        "seed",
        "repetitions",
        "warmupRuns",
        "unit",
        "operation",
        "count",
        "mean",
        "median",
        "standardDeviation",
        "min",
        "max",
        "q1",
        "q3",
        "iqr",
      ]);
    });

    it("should create one row for each operation", () => {
      const rows = createSummaryCsv([result]).trim().split("\n");

      expect(rows).toHaveLength(5);

      expect(rows.slice(1).map((row) => row.split(",")[9])).toEqual([
        "insertionTime",
        "successfulSearchTime",
        "unsuccessfulSearchTime",
        "deletionTime",
      ]);
    });

    it("should preserve benchmark configuration", () => {
      const [, row] = createSummaryCsv([result]).trim().split("\n");

      expect(row.split(",").slice(0, 9)).toEqual([
        "AVL Tree",
        "1000",
        "random",
        "sparseRandom",
        "mixed",
        "2026",
        "3",
        "1",
        "ms",
      ]);
    });

    it("should preserve statistical values", () => {
      const [, row] = createSummaryCsv([result]).trim().split("\n");

      expect(row.split(",").slice(10).map(Number)).toEqual([
        3, // count
        2, // mean
        2, // median
        1, // standard deviation
        1, // min
        3, // max
        1.5, // q1
        2.5, // q3
        1, // IQR
      ]);
    });

    it("should support multiple benchmark results", () => {
      const rows = createSummaryCsv([
        result,
        { ...result, structure: "Splay Tree" },
      ])
        .trim()
        .split("\n");

      expect(rows).toHaveLength(9);
    });

    it("should return only headers for empty results", () => {
      expect(createSummaryCsv([]).trim().split("\n")).toHaveLength(1);
    });

    it("should escape commas and quotes in CSV values", () => {
      const csv = createSummaryCsv([
        {
          ...result,
          structure: 'Tree, "example"',
        },
      ]);

      expect(csv).toContain('"Tree, ""example"""');
    });
  });

  describe("createRunsCsv", () => {
    it("should include all required column headers", () => {
      const [header] = createRunsCsv([result]).trim().split("\n");

      expect(header.split(",")).toEqual([
        "structure",
        "size",
        "order",
        "distribution",
        "unsuccessfulSearchScenario",
        "seed",
        "repetitions",
        "warmupRuns",
        "unit",
        "run",
        "operation",
        "time",
      ]);
    });

    it("should create one row per operation and repetition", () => {
      const rows = createRunsCsv([result]).trim().split("\n");

      expect(rows).toHaveLength(13);
    });

    it("should number repetitions starting from one", () => {
      const rows = createRunsCsv([result]).trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[9]))).toEqual([
        1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3,
      ]);
    });

    it("should preserve raw measurement values", () => {
      const rows = createRunsCsv([result]).trim().split("\n").slice(1);

      expect(rows.map((row) => Number(row.split(",")[11]))).toEqual([
        1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3,
      ]);
    });

    it("should return only headers for empty results", () => {
      expect(createRunsCsv([]).trim().split("\n")).toHaveLength(1);
    });
  });

  describe("exportBenchmarkResults", () => {
    it("should create the output directory and all files", () => {
      const directory = join(createTemporaryDirectory(), "nested", "results");

      exportBenchmarkResults([result], directory);

      expect(existsSync(join(directory, "extended-results.json"))).toBe(true);

      expect(existsSync(join(directory, "extended-summary.csv"))).toBe(true);

      expect(existsSync(join(directory, "extended-runs.csv"))).toBe(true);
    });

    it("should preserve complete results in JSON", () => {
      const directory = createTemporaryDirectory();

      exportBenchmarkResults([result], directory);

      const content = readFileSync(
        join(directory, "extended-results.json"),
        "utf8",
      );

      expect(JSON.parse(content)).toEqual([result]);
    });

    it("should export correct summary CSV content", () => {
      const directory = createTemporaryDirectory();

      exportBenchmarkResults([result], directory);

      expect(
        readFileSync(join(directory, "extended-summary.csv"), "utf8"),
      ).toBe(createSummaryCsv([result]));
    });

    it("should export correct raw runs CSV content", () => {
      const directory = createTemporaryDirectory();

      exportBenchmarkResults([result], directory);

      expect(readFileSync(join(directory, "extended-runs.csv"), "utf8")).toBe(
        createRunsCsv([result]),
      );
    });

    it("should overwrite previous results", () => {
      const directory = createTemporaryDirectory();

      exportBenchmarkResults([result], directory);
      exportBenchmarkResults([], directory);

      const content = readFileSync(
        join(directory, "extended-results.json"),
        "utf8",
      );

      expect(JSON.parse(content)).toEqual([]);
    });
  });
});
