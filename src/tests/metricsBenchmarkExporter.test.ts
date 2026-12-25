import { mkdtempSync, readFileSync, rmSync } from "node:fs";

import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  createMetricsCsv,
  exportMetricsResults,
} from "../benchmarks/metricsBenchmarkExporter";

import type { MetricsExperimentResult } from "../benchmarks/metricsExperiment";

import {
  createEmptyMetrics,
  type StructureMetrics,
} from "../structures/instrumented/StructureMetrics";

function createOperation(metrics: Partial<StructureMetrics>) {
  return {
    operationCount: 3,
    metrics: {
      ...createEmptyMetrics(),
      ...metrics,
    },
  };
}

const result: MetricsExperimentResult = {
  structure: "Hash Table",
  size: 3,
  order: "random",
  distribution: "sparseRandom",
  unsuccessfulSearchScenario: "mixed",
  seed: 2026,

  operations: {
    insertion: createOperation({
      collisions: 2,
      chainVisits: 3,
    }),
    successfulSearch: createOperation({
      chainVisits: 6,
    }),
    unsuccessfulSearch: createOperation({
      chainVisits: 9,
    }),
    deletion: createOperation({
      chainVisits: 5,
    }),
  },
};

describe("Metrics benchmark exporter", () => {
  describe("CSV content", () => {
    it("should generate the expected CSV header", () => {
      const header = createMetricsCsv([result]).trim().split("\n")[0];

      expect(header).toBe(
        "structure,size,order,distribution," +
          "unsuccessfulSearchScenario,seed,operation," +
          "operationCount,rotations,collisions,rehashes," +
          "rehashedNodes,chainVisits",
      );
    });

    it("should export all operations and metrics correctly", () => {
      const rows = createMetricsCsv([result]).trim().split("\n").slice(1);

      expect(rows).toEqual([
        "Hash Table,3,random,sparseRandom,mixed,2026,insertion,3,0,2,0,0,3",
        "Hash Table,3,random,sparseRandom,mixed,2026,successfulSearch,3,0,0,0,0,6",
        "Hash Table,3,random,sparseRandom,mixed,2026,unsuccessfulSearch,3,0,0,0,0,9",
        "Hash Table,3,random,sparseRandom,mixed,2026,deletion,3,0,0,0,0,5",
      ]);
    });
  });

  describe("CSV formatting", () => {
    it("should escape commas and quotation marks", () => {
      const escapedResult = {
        ...result,
        structure: 'Hash, "test"',
      };

      expect(createMetricsCsv([escapedResult])).toContain('"Hash, ""test"""');
    });

    it("should return only the header for empty results", () => {
      expect(createMetricsCsv([]).trim().split("\n")).toHaveLength(1);
    });
  });

  describe("file export", () => {
    it("should export JSON and CSV files", () => {
      const directory = mkdtempSync(join(tmpdir(), "metrics-benchmark-"));

      try {
        exportMetricsResults([result], directory);

        expect(
          JSON.parse(
            readFileSync(join(directory, "metrics-results.json"), "utf8"),
          ),
        ).toEqual([result]);

        expect(
          readFileSync(join(directory, "metrics-summary.csv"), "utf8"),
        ).toBe(createMetricsCsv([result]));
      } finally {
        rmSync(directory, {
          recursive: true,
          force: true,
        });
      }
    });
  });
});
