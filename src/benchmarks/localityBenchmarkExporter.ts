import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { LocalityExperimentResult } from "./localityExperiment";
import type { LocalityScenario } from "./localityBenchmark";
import type { StatisticsSummary } from "./statistics";

const SCENARIOS: readonly LocalityScenario[] = [
  "repeatedSearch",
  "distinctSearch",
];

const CONFIGURATION_HEADERS = [
  "structure",
  "size",
  "hotKeyCount",
  "rounds",
  "seed",
  "repetitions",
  "warmupRuns",
  "order",
  "distribution",
  "unit",
];

function configurationValues(
  result: LocalityExperimentResult,
): (string | number)[] {
  return [
    result.structure,
    result.size,
    result.hotKeyCount,
    result.rounds,
    result.seed,
    result.repetitions,
    result.warmupRuns,
    result.order,
    result.distribution,
    result.unit,
  ];
}

function statisticsValues(statistics: StatisticsSummary): number[] {
  return [
    statistics.count,
    statistics.mean,
    statistics.median,
    statistics.standardDeviation,
    statistics.min,
    statistics.max,
    statistics.q1,
    statistics.q3,
    statistics.iqr,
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

export function createLocalitySummaryCsv(
  results: readonly LocalityExperimentResult[],
): string {
  const rows: (string | number)[][] = [
    [
      ...CONFIGURATION_HEADERS,
      "scenario",
      "round",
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
    for (const scenario of SCENARIOS) {
      const statistics = result.statistics[scenario];

      for (const [index, round] of statistics.rounds.entries()) {
        rows.push([
          ...configurationValues(result),
          scenario,
          index + 1,
          ...statisticsValues(round),
        ]);
      }

      rows.push([
        ...configurationValues(result),
        scenario,
        "total",
        ...statisticsValues(statistics.total),
      ]);
    }
  }

  return toCsv(rows);
}

export function createLocalityRunsCsv(
  results: readonly LocalityExperimentResult[],
): string {
  const rows: (string | number)[][] = [
    [...CONFIGURATION_HEADERS, "scenario", "run", "round", "time"],
  ];

  for (const result of results) {
    for (const scenario of SCENARIOS) {
      for (const [runIndex, run] of result.runs.entries()) {
        const durations = run[scenario];

        for (const [roundIndex, duration] of durations.entries()) {
          rows.push([
            ...configurationValues(result),
            scenario,
            runIndex + 1,
            roundIndex + 1,
            duration,
          ]);
        }

        rows.push([
          ...configurationValues(result),
          scenario,
          runIndex + 1,
          "total",
          durations.reduce((sum, duration) => sum + duration, 0),
        ]);
      }
    }
  }

  return toCsv(rows);
}

export function exportLocalityResults(
  results: readonly LocalityExperimentResult[],
  outputDirectory: string,
): void {
  mkdirSync(outputDirectory, { recursive: true });

  writeFileSync(
    join(outputDirectory, "locality-results.json"),
    JSON.stringify(results, null, 2),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "locality-summary.csv"),
    createLocalitySummaryCsv(results),
    "utf8",
  );

  writeFileSync(
    join(outputDirectory, "locality-runs.csv"),
    createLocalityRunsCsv(results),
    "utf8",
  );
}
