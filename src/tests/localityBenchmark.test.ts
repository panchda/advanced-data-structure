import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DataStructure } from "../structures/DataStructure";
import { AVLTree } from "../structures/avl/AVLTree";
import { SplayTree } from "../structures/splay/SplayTree";
import { measureTime } from "../benchmarks/measureTime";
import { runLocalityBenchmark } from "../benchmarks/localityBenchmark";
import {
  generateLocalitySequences,
  type LocalitySequences,
} from "../benchmarks/localityDataGenerator";

vi.mock("../benchmarks/measureTime", () => ({
  measureTime: vi.fn(),
}));

const sequences: LocalitySequences = {
  insertion: [1, 2, 3, 4],
  repeatedSearch: [
    [1, 2],
    [2, 1],
  ],
  distinctSearch: [
    [1, 2],
    [3, 4],
  ],
};

function createStructure(): DataStructure {
  const keys = new Set<number>();

  return {
    insert: (key) => {
      keys.add(key);
    },
    search: (key) => keys.has(key),
    delete: (key) => keys.delete(key),
  };
}

describe("Locality benchmark", () => {
  beforeEach(() => {
    vi.mocked(measureTime).mockReset();

    vi.mocked(measureTime).mockImplementation((operation) => {
      operation();
      return 1;
    });
  });

  describe("structure lifecycle", () => {
    it("should create a fresh structure for each scenario and repetition", () => {
      const factory = vi.fn(createStructure);

      runLocalityBenchmark(factory, sequences, 2, 1);

      expect(factory).toHaveBeenCalledTimes(6);
    });

    it("should preserve the structure between rounds and alternate scenario order", () => {
      const searchLogs: number[][] = [];

      const factory = (): DataStructure => {
        const structure = createStructure();
        const log: number[] = [];

        searchLogs.push(log);

        return {
          insert: (key) => structure.insert(key),
          search: (key) => {
            log.push(key);
            return structure.search(key);
          },
          delete: (key) => structure.delete(key),
        };
      };

      runLocalityBenchmark(factory, sequences, 2, 0);

      expect(searchLogs).toEqual([
        [1, 2, 2, 1],
        [1, 2, 3, 4],
        [1, 2, 3, 4],
        [1, 2, 2, 1],
      ]);
    });

    it("should exclude insertion from the measured operation", () => {
      let measuring = false;

      vi.mocked(measureTime).mockImplementation((operation) => {
        measuring = true;

        try {
          operation();
          return 1;
        } finally {
          measuring = false;
        }
      });

      const factory = (): DataStructure => {
        const structure = createStructure();

        return {
          insert: (key) => {
            expect(measuring).toBe(false);
            structure.insert(key);
          },
          search: (key) => {
            expect(measuring).toBe(true);
            return structure.search(key);
          },
          delete: (key) => structure.delete(key),
        };
      };

      runLocalityBenchmark(factory, sequences, 2, 0);

      expect(measureTime).toHaveBeenCalledTimes(8);
    });
  });

  describe("results and statistics", () => {
    it("should exclude warm-up runs from the results", () => {
      let call = 0;

      vi.mocked(measureTime).mockImplementation((operation) => {
        operation();
        return ++call;
      });

      const result = runLocalityBenchmark(createStructure, sequences, 2, 1);

      expect(result.runs).toEqual([
        {
          repeatedSearch: [5, 6],
          distinctSearch: [7, 8],
        },
        {
          repeatedSearch: [11, 12],
          distinctSearch: [9, 10],
        },
      ]);

      expect(result.statistics.repeatedSearch.rounds[0].count).toBe(2);

      expect(result.statistics.repeatedSearch.rounds[0].median).toBe(8);
      expect(result.statistics.repeatedSearch.rounds[1].median).toBe(9);
      expect(result.statistics.repeatedSearch.total.median).toBe(17);
    });

    it("should calculate the median total from individual run totals", () => {
      const durations = [1, 100, 1, 1, 1, 1, 100, 1, 2, 2, 1, 1];

      let index = 0;

      vi.mocked(measureTime).mockImplementation((operation) => {
        operation();
        return durations[index++];
      });

      const result = runLocalityBenchmark(createStructure, sequences, 3, 0);

      const statistics = result.statistics.repeatedSearch;

      expect(statistics.rounds[0].median).toBe(2);
      expect(statistics.rounds[1].median).toBe(2);
      expect(statistics.total.median).toBe(101);
    });
  });

  describe("integration with data structures", () => {
    it.each([
      { name: "AVL Tree", create: () => new AVLTree() },
      { name: "Splay Tree", create: () => new SplayTree() },
    ])("should execute search scenarios using $name", ({ create }) => {
      const generated = generateLocalitySequences(100, 10, 5);

      const result = runLocalityBenchmark(create, generated, 2, 0);

      expect(result.runs).toHaveLength(2);

      expect(result.statistics.repeatedSearch.rounds).toHaveLength(5);
      expect(result.statistics.distinctSearch.rounds).toHaveLength(5);
    });
  });

  describe("validation", () => {
    it.each([
      { repetitions: 0, warmupRuns: 1 },
      { repetitions: 1, warmupRuns: 1 },
      { repetitions: 2.5, warmupRuns: 1 },
      { repetitions: 2, warmupRuns: -1 },
      { repetitions: 2, warmupRuns: 0.5 },
    ])(
      "should reject repetitions=$repetitions and warmupRuns=$warmupRuns",
      ({ repetitions, warmupRuns }) => {
        expect(() =>
          runLocalityBenchmark(
            createStructure,
            sequences,
            repetitions,
            warmupRuns,
          ),
        ).toThrow(RangeError);
      },
    );

    it.each([
      {
        ...sequences,
        repeatedSearch: [[1, 2]],
      },
      {
        ...sequences,
        repeatedSearch: [[], []],
      },
      {
        ...sequences,
        distinctSearch: [[1, 2]],
      },
      {
        ...sequences,
        distinctSearch: [[1, 2], [3]],
      },
    ])("should reject invalid search sequences", (invalidSequences) => {
      expect(() =>
        runLocalityBenchmark(createStructure, invalidSequences, 2, 0),
      ).toThrow(RangeError);
    });

    it("should throw when an expected search key is missing", () => {
      const invalidSequences: LocalitySequences = {
        ...sequences,
        repeatedSearch: [
          [1, 2],
          [1, 99],
        ],
      };

      expect(() =>
        runLocalityBenchmark(createStructure, invalidSequences, 2, 0),
      ).toThrow("Expected key 99 was not found");
    });
  });
});
