import { mkdtempSync, readFileSync, rmSync } from "node:fs";

import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  createLocalitySummaryCsv,
  createLocalityRunsCsv,
  exportLocalityResults,
} from "../benchmarks/localityBenchmarkExporter";

import type { LocalityExperimentResult } from "../benchmarks/localityExperiment";
import { summarize } from "../benchmarks/statistics";

const result: LocalityExperimentResult = {
  structure: "AVL Tree",
  size: 4,
  hotKeyCount: 2,
  rounds: 2,
  seed: 2026,
  repetitions: 2,
  warmupRuns: 1,
  order: "random",
  distribution: "sparseRandom",
  unit: "ms",

  runs: [
    {
      repeatedSearch: [1, 2],
      distinctSearch: [5, 6],
    },
    {
      repeatedSearch: [3, 4],
      distinctSearch: [7, 8],
    },
  ],

  statistics: {
    repeatedSearch: {
      rounds: [summarize([1, 3]), summarize([2, 4])],
      total: summarize([3, 7]),
    },
    distinctSearch: {
      rounds: [summarize([5, 7]), summarize([6, 8])],
      total: summarize([11, 15]),
    },
  },
};

describe("Locality benchmark exporter", () => {
  describe("summary CSV", () => {
    it("should generate the expected summary header", () => {
      const header = createLocalitySummaryCsv([result]).trim().split("\n")[0];

      expect(header).toBe(
        "structure,size,hotKeyCount,rounds,seed,repetitions," +
          "warmupRuns,order,distribution,unit,scenario,round," +
          "count,mean,median,standardDeviation,min,max,q1,q3,iqr",
      );
    });

    it("should export round statistics and total statistics for both scenarios", () => {
      const rows = createLocalitySummaryCsv([result])
        .trim()
        .split("\n")
        .slice(1)
        .map((row) => row.split(","));

      expect(rows).toHaveLength(6);

      const repeatedTotal = rows.find(
        (row) => row[10] === "repeatedSearch" && row[11] === "total",
      );

      const distinctTotal = rows.find(
        (row) => row[10] === "distinctSearch" && row[11] === "total",
      );

      expect(repeatedTotal?.[14]).toBe("5");
      expect(distinctTotal?.[14]).toBe("13");
    });
  });

  describe("runs CSV", () => {
    it("should export all individual round times and calculated totals", () => {
      const rows = createLocalityRunsCsv([result])
        .trim()
        .split("\n")
        .slice(1)
        .map((row) => row.split(","));

      expect(rows).toHaveLength(12);

      const firstRound = rows.find(
        (row) =>
          row[10] === "repeatedSearch" && row[11] === "1" && row[12] === "1",
      );

      const secondRunTotal = rows.find(
        (row) =>
          row[10] === "repeatedSearch" &&
          row[11] === "2" &&
          row[12] === "total",
      );

      expect(firstRound?.[13]).toBe("1");
      expect(secondRunTotal?.[13]).toBe("7");
    });
  });

  describe("CSV formatting", () => {
    it("should escape commas and quotation marks", () => {
      const escapedResult = {
        ...result,
        structure: 'AVL, "test"',
      };

      expect(createLocalitySummaryCsv([escapedResult])).toContain(
        '"AVL, ""test"""',
      );

      expect(createLocalityRunsCsv([escapedResult])).toContain(
        '"AVL, ""test"""',
      );
    });

    it("should return only headers for empty results", () => {
      expect(createLocalitySummaryCsv([]).trim().split("\n")).toHaveLength(1);

      expect(createLocalityRunsCsv([]).trim().split("\n")).toHaveLength(1);
    });
  });

  describe("file export", () => {
    it("should export JSON, summary CSV and runs CSV files", () => {
      const directory = mkdtempSync(join(tmpdir(), "locality-benchmark-"));

      try {
        exportLocalityResults([result], directory);

        expect(
          JSON.parse(
            readFileSync(join(directory, "locality-results.json"), "utf8"),
          ),
        ).toEqual([result]);

        expect(
          readFileSync(join(directory, "locality-summary.csv"), "utf8"),
        ).toBe(createLocalitySummaryCsv([result]));

        expect(readFileSync(join(directory, "locality-runs.csv"), "utf8")).toBe(
          createLocalityRunsCsv([result]),
        );
      } finally {
        rmSync(directory, {
          recursive: true,
          force: true,
        });
      }
    });
  });
});
