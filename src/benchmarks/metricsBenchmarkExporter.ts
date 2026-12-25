import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { MetricsExperimentResult } from "./metricsExperiment";
import type { MetricsOperation } from "./metricsBenchmark";

const OPERATIONS: readonly MetricsOperation[] = [
  "insertion",
  "successfulSearch",
  "unsuccessfulSearch",
  "deletion",
];

const HEADERS = [
  "structure",
  "size",
  "order",
  "distribution",
  "unsuccessfulSearchScenario",
  "seed",
  "operation",
  "operationCount",
  "rotations",
  "collisions",
  "rehashes",
  "rehashedNodes",
  "chainVisits",
];

function escapeCsvValue(value: string | number): string {
  const text = String(value);

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export function createMetricsCsv(
  results: readonly MetricsExperimentResult[],
): string {
  const rows: (string | number)[][] = [HEADERS];

  for (const result of results) {
    for (const operation of OPERATIONS) {
      const measurement = result.operations[operation];
      const metrics = measurement.metrics;

      rows.push([
        result.structure,
        result.size,
        result.order,
        result.distribution,
        result.unsuccessfulSearchScenario,
        result.seed,
        operation,
        measurement.operationCount,
        metrics.rotations,
        metrics.collisions,
        metrics.rehashes,
        metrics.rehashedNodes,
        metrics.chainVisits,
      ]);
    }
  }

  return rows.map((row) => row.map(escapeCsvValue).join(",")).join("\n") + "\n";
}

export function exportMetricsResults(
  results: readonly MetricsExperimentResult[],
  outputDirectory: string,
): void {
  mkdirSync(outputDirectory, { recursive: true });

  writeFileSync(
    join(outputDirectory, "metrics-results.json"),
    JSON.stringify(results, null, 2),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "metrics-summary.csv"),
    createMetricsCsv(results),
    "utf8",
  );
}
