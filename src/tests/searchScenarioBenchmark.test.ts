import { describe, expect, it } from "vitest";

import { runSearchScenarioBenchmarks } from "../benchmarks/searchScenarioBenchmark";

import {
  STRUCTURES,
  SEARCH_BENCHMARK_ORDER,
  SEARCH_BENCHMARK_DISTRIBUTION,
  SEARCH_BENCHMARK_SCENARIOS,
  BENCHMARK_SEED,
  BENCHMARK_REPETITIONS,
  BENCHMARK_WARMUP_RUNS,
} from "../benchmarks/benchmarkConfig";

describe("Search scenario benchmark", () => {
  it("should execute all configured search scenarios", () => {
    const results = runSearchScenarioBenchmarks([100]);

    expect(results).toHaveLength(
      STRUCTURES.length * SEARCH_BENCHMARK_SCENARIOS.length,
    );

    expect(
      new Set(results.map((result) => result.unsuccessfulSearchScenario)),
    ).toEqual(new Set(SEARCH_BENCHMARK_SCENARIOS));
  });

  it("should execute every size and scenario combination", () => {
    const sizes = [100, 200];
    const scenarios = ["belowMin", "withinRange"] as const;

    const results = runSearchScenarioBenchmarks(sizes, scenarios);

    expect(results).toHaveLength(
      sizes.length * scenarios.length * STRUCTURES.length,
    );

    for (const size of sizes) {
      for (const scenario of scenarios) {
        const matching = results.filter(
          (result) =>
            result.size === size &&
            result.unsuccessfulSearchScenario === scenario,
        );

        expect(matching.map((result) => result.structure)).toEqual(
          STRUCTURES.map((structure) => structure.name),
        );
      }
    }
  });

  it("should preserve the configured benchmark parameters", () => {
    const results = runSearchScenarioBenchmarks([100], ["mixed"]);

    for (const result of results) {
      expect(result.order).toBe(SEARCH_BENCHMARK_ORDER);
      expect(result.distribution).toBe(SEARCH_BENCHMARK_DISTRIBUTION);
      expect(result.seed).toBe(BENCHMARK_SEED);
      expect(result.repetitions).toBe(BENCHMARK_REPETITIONS);
      expect(result.warmupRuns).toBe(BENCHMARK_WARMUP_RUNS);
      expect(result.unit).toBe("ms");
    }
  });

  it("should preserve all measured runs", () => {
    const results = runSearchScenarioBenchmarks([100], ["mixed"]);

    for (const result of results) {
      expect(result.runs).toHaveLength(BENCHMARK_REPETITIONS);
    }
  });

  it("should calculate unsuccessful search statistics", () => {
    const results = runSearchScenarioBenchmarks([100], ["mixed"]);

    for (const result of results) {
      const statistics = result.statistics.unsuccessfulSearchTime;

      expect(statistics.count).toBe(BENCHMARK_REPETITIONS);
      expect(statistics.median).toBe(result.median.unsuccessfulSearchTime);
      expect(statistics.min).toBeGreaterThanOrEqual(0);
      expect(statistics.standardDeviation).toBeGreaterThanOrEqual(0);
      expect(statistics.iqr).toBeGreaterThanOrEqual(0);
      expect(statistics.min).toBeLessThanOrEqual(statistics.median);
      expect(statistics.max).toBeGreaterThanOrEqual(statistics.median);
    }
  });

  it("should return no results for an empty size list", () => {
    expect(runSearchScenarioBenchmarks([])).toEqual([]);
  });

  it("should return no results for an empty scenario list", () => {
    expect(runSearchScenarioBenchmarks([100], [])).toEqual([]);
  });

  it("should reject invalid dataset sizes", () => {
    expect(() => runSearchScenarioBenchmarks([-1], ["mixed"])).toThrow(
      RangeError,
    );
  });
});
