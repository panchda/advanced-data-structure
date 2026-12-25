import { beforeAll, describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALITY_CONFIG,
  runLocalityExperiments,
  type LocalityExperimentResult,
} from "../benchmarks/localityExperiment";

describe("Locality experiment", () => {
  const config = {
    sizes: [20, 30],
    hotKeyCount: 2,
    rounds: 3,
    seed: 2026,
    repetitions: 2,
    warmupRuns: 0,
  };

  let results: LocalityExperimentResult[];

  beforeAll(() => {
    results = runLocalityExperiments(config);
  });

  describe("configuration", () => {
    it("should use the expected default configuration", () => {
      expect(DEFAULT_LOCALITY_CONFIG).toEqual({
        sizes: [10_000, 50_000, 100_000],
        hotKeyCount: 1_000,
        rounds: 10,
        seed: 2026,
        repetitions: 10,
        warmupRuns: 1,
      });
    });

    it("should execute all combinations of sizes and structures", () => {
      expect(results.map((result) => [result.size, result.structure])).toEqual([
        [20, "AVL Tree"],
        [20, "Splay Tree"],
        [30, "AVL Tree"],
        [30, "Splay Tree"],
      ]);
    });

    it("should preserve experiment configuration in the results", () => {
      for (const result of results) {
        expect(result).toMatchObject({
          hotKeyCount: config.hotKeyCount,
          rounds: config.rounds,
          seed: config.seed,
          repetitions: config.repetitions,
          warmupRuns: config.warmupRuns,
          order: "random",
          distribution: "sparseRandom",
          unit: "ms",
        });
      }
    });
  });

  describe("results", () => {
    it("should return complete and valid measurement results", () => {
      for (const result of results) {
        expect(result.runs).toHaveLength(config.repetitions);

        for (const scenario of ["repeatedSearch", "distinctSearch"] as const) {
          expect(result.statistics[scenario].rounds).toHaveLength(
            config.rounds,
          );

          expect(result.statistics[scenario].total.count).toBe(
            config.repetitions,
          );

          for (const run of result.runs) {
            expect(run[scenario]).toHaveLength(config.rounds);

            for (const duration of run[scenario]) {
              expect(Number.isFinite(duration)).toBe(true);
              expect(duration).toBeGreaterThanOrEqual(0);
            }
          }
        }
      }
    });
  });
});
