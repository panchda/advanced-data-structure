import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { ExtendedBenchmarkResult } from "./extendedBenchmark";
import type { BenchmarkResult } from "./benchmarkRunner";

const OPERATIONS = [
  "insertionTime",
  "successfulSearchTime",
  "unsuccessfulSearchTime",
  "deletionTime",
] as const satisfies readonly (keyof BenchmarkResult)[];

const CONFIGURATION_HEADERS = [
  "structure",
  "size",
  "order",
  "distribution",
  "unsuccessfulSearchScenario",
  "seed",
  "repetitions",
  "warmupRuns",
  "unit",
];

function configurationValues(
  result: ExtendedBenchmarkResult,
): (string | number)[] {
  return [
    result.structure,
    result.size,
    result.order,
    result.distribution,
    result.unsuccessfulSearchScenario,
    result.seed,
    result.repetitions,
    result.warmupRuns,
    result.unit,
  ];
}

function escapeCsvValue(value: string | number): string {
  const text = String(value);

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function toCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(escapeCsvValue).join(",")).join("\n") + "\n";
}

export function createSummaryCsv(
  results: readonly ExtendedBenchmarkResult[],
): string {
  const rows: (string | number)[][] = [
    [
      ...CONFIGURATION_HEADERS,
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
    ],
  ];

  for (const result of results) {
    for (const operation of OPERATIONS) {
      const statistics = result.statistics[operation];

      rows.push([
        ...configurationValues(result),
        operation,
        statistics.count,
        statistics.mean,
        statistics.median,
        statistics.standardDeviation,
        statistics.min,
        statistics.max,
        statistics.q1,
        statistics.q3,
        statistics.iqr,
      ]);
    }
  }

  return toCsv(rows);
}

export function createRunsCsv(
  results: readonly ExtendedBenchmarkResult[],
): string {
  const rows: (string | number)[][] = [
    [...CONFIGURATION_HEADERS, "run", "operation", "time"],
  ];

  for (const result of results) {
    for (const [index, run] of result.runs.entries()) {
      for (const operation of OPERATIONS) {
        rows.push([
          ...configurationValues(result),
          index + 1,
          operation,
          run[operation],
        ]);
      }
    }
  }

  return toCsv(rows);
}

export function exportBenchmarkResults(
  results: readonly ExtendedBenchmarkResult[],
  outputDirectory: string,
): void {
  mkdirSync(outputDirectory, { recursive: true });

  writeFileSync(
    join(outputDirectory, "extended-results.json"),
    JSON.stringify(results, null, 2),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "extended-summary.csv"),
    createSummaryCsv(results),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "extended-runs.csv"),
    createRunsCsv(results),
    "utf8",
  );
}
