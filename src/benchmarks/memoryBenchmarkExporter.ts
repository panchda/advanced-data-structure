import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { runMemoryBenchmarks } from "./memoryBenchmark";

type MemoryBenchmarkResult = ReturnType<typeof runMemoryBenchmarks>[number];

const CONFIGURATION_HEADERS = [
  "structure",
  "size",
  "order",
  "distribution",
  "seed",
  "repetitions",
  "warmupRuns",
  "instanceCount",
  "unit",
];

function configurationValues(
  result: MemoryBenchmarkResult,
): (string | number)[] {
  return [
    result.structure,
    result.size,
    result.order,
    result.distribution,
    result.seed,
    result.repetitions,
    result.warmupRuns,
    result.instanceCount,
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

export function createMemorySummaryCsv(
  results: readonly MemoryBenchmarkResult[],
): string {
  const rows: (string | number)[][] = [
    [
      ...CONFIGURATION_HEADERS,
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
    const statistics = result.statistics;

    rows.push([
      ...configurationValues(result),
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

  return toCsv(rows);
}

export function createMemoryRunsCsv(
  results: readonly MemoryBenchmarkResult[],
): string {
  const rows: (string | number)[][] = [
    [...CONFIGURATION_HEADERS, "run", "memoryDifference"],
  ];

  for (const result of results) {
    for (const [index, memoryDifference] of result.runs.entries()) {
      rows.push([...configurationValues(result), index + 1, memoryDifference]);
    }
  }

  return toCsv(rows);
}

export function exportMemoryBenchmarkResults(
  results: readonly MemoryBenchmarkResult[],
  outputDirectory: string,
): void {
  mkdirSync(outputDirectory, { recursive: true });

  writeFileSync(
    join(outputDirectory, "memory-results.json"),
    JSON.stringify(results, null, 2),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "memory-summary.csv"),
    createMemorySummaryCsv(results),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "memory-runs.csv"),
    createMemoryRunsCsv(results),
    "utf8",
  );
}
