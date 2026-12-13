import { describe, expect, it } from "vitest";
import {
  BLOCK_SIZE,
  KEY_RANGE_MULTIPLIER,
  generateData,
  generateOperationSequences,
  shuffle,
  generateKeys,
  applyDataOrder,
  generateMissingKeys,
  generateBenchmarkSequences,
} from "../benchmarks/dataGenerator";

describe("Data generator", () => {
  describe("Sorted data", () => {
    it("should generate ascending keys", () => {
      expect(generateData(5, "sorted")).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe("Random data", () => {
    it("should preserve all unique keys", () => {
      const data = generateData(1000, "random");

      expect(data).toHaveLength(1000);
      expect(new Set(data).size).toBe(1000);
      expect([...data].sort((a, b) => a - b)).toEqual(
        generateData(1000, "sorted"),
      );
    });

    it("should be reproducible with the same seed", () => {
      expect(generateData(1000, "random", 2026)).toEqual(
        generateData(1000, "random", 2026),
      );
    });

    it("should produce different orders for different seeds", () => {
      expect(generateData(1000, "random", 2026)).not.toEqual(
        generateData(1000, "random", 2027),
      );
    });
  });

  describe("Partially sorted data", () => {
    it("should preserve all keys", () => {
      const data = generateData(1000, "partiallySorted");

      expect([...data].sort((a, b) => a - b)).toEqual(
        generateData(1000, "sorted"),
      );
    });

    it("should keep each block internally sorted", () => {
      const data = generateData(1000, "partiallySorted");

      for (let i = 0; i < data.length; i += BLOCK_SIZE) {
        const block = data.slice(i, i + BLOCK_SIZE);

        expect(block).toEqual([...block].sort((a, b) => a - b));
      }
    });

    it("should be reproducible", () => {
      expect(generateData(1000, "partiallySorted")).toEqual(
        generateData(1000, "partiallySorted"),
      );
    });
  });

  describe("Edge cases", () => {
    it("should handle empty datasets", () => {
      expect(generateData(0, "random")).toEqual([]);
      expect(generateData(0, "sorted")).toEqual([]);
      expect(generateData(0, "partiallySorted")).toEqual([]);
    });

    it("should reject invalid sizes", () => {
      expect(() => generateData(-1, "random")).toThrow(RangeError);
      expect(() => generateData(1.5, "sorted")).toThrow(RangeError);
    });

    it("should not mutate the original array when shuffling", () => {
      const original = [1, 2, 3, 4, 5];

      shuffle(original);

      expect(original).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe("generateOperationSequences", () => {
    it("should generate the correct number of keys", () => {
      const sequences = generateOperationSequences(100);

      expect(sequences.successfulSearch).toHaveLength(100);
      expect(sequences.unsuccessfulSearch).toHaveLength(100);
      expect(sequences.deletion).toHaveLength(100);
    });

    it("should generate valid successful search keys", () => {
      const { successfulSearch } = generateOperationSequences(100);

      expect([...successfulSearch].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 100 }, (_, index) => index + 1),
      );
    });

    it("should generate only missing keys for unsuccessful search", () => {
      const { unsuccessfulSearch } = generateOperationSequences(100);

      expect([...unsuccessfulSearch].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 100 }, (_, index) => index + 101),
      );
    });

    it("should generate valid deletion keys", () => {
      const { deletion } = generateOperationSequences(100);

      expect([...deletion].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 100 }, (_, index) => index + 1),
      );
    });

    it("should produce reproducible sequences for the same seed", () => {
      expect(generateOperationSequences(100, 2026)).toEqual(
        generateOperationSequences(100, 2026),
      );
    });

    it("should handle an empty dataset", () => {
      expect(generateOperationSequences(0)).toEqual({
        successfulSearch: [],
        unsuccessfulSearch: [],
        deletion: [],
      });
    });
  });

  describe("generateKeys", () => {
    it("should generate sequential keys", () => {
      expect(generateKeys(5, "sequential")).toEqual([1, 2, 3, 4, 5]);
    });

    it("should generate unique sparse random keys", () => {
      const keys = generateKeys(1000, "sparseRandom");

      expect(keys).toHaveLength(1000);
      expect(new Set(keys).size).toBe(1000);
    });

    it("should keep sparse random keys within the expected range", () => {
      const size = 1000;
      const keys = generateKeys(size, "sparseRandom");

      expect(
        keys.every(
          (key) =>
            Number.isSafeInteger(key) &&
            key >= 1 &&
            key <= size * KEY_RANGE_MULTIPLIER,
        ),
      ).toBe(true);
    });

    it("should return keys in ascending order", () => {
      const keys = generateKeys(1000, "sparseRandom");

      expect(keys).toEqual([...keys].sort((a, b) => a - b));
    });

    it("should be reproducible with the same seed", () => {
      expect(generateKeys(1000, "sparseRandom", 2026)).toEqual(
        generateKeys(1000, "sparseRandom", 2026),
      );
    });

    it("should generate different keys for different seeds", () => {
      expect(generateKeys(1000, "sparseRandom", 2026)).not.toEqual(
        generateKeys(1000, "sparseRandom", 2027),
      );
    });

    it("should handle empty datasets", () => {
      expect(generateKeys(0, "sequential")).toEqual([]);
      expect(generateKeys(0, "sparseRandom")).toEqual([]);
    });

    it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])(
      "should reject invalid size %s",
      (size) => {
        expect(() => generateKeys(size, "sparseRandom")).toThrow(RangeError);
      },
    );
  });

  describe("applyDataOrder", () => {
    const keys = generateKeys(1000, "sparseRandom");

    it("should sort keys in ascending order", () => {
      expect(applyDataOrder([30, 10, 20], "sorted")).toEqual([10, 20, 30]);
    });

    it.each(["sorted", "random", "partiallySorted"] as const)(
      "should preserve all keys for %s order",
      (order) => {
        const result = applyDataOrder(keys, order);

        expect(result).toHaveLength(keys.length);
        expect([...result].sort((a, b) => a - b)).toEqual(keys);
      },
    );

    it("should shuffle keys for random order", () => {
      expect(applyDataOrder(keys, "random")).not.toEqual(keys);
    });

    it("should preserve internally sorted blocks", () => {
      const result = applyDataOrder(keys, "partiallySorted");

      for (let i = 0; i < result.length; i += BLOCK_SIZE) {
        const block = result.slice(i, i + BLOCK_SIZE);

        expect(block).toEqual([...block].sort((a, b) => a - b));
      }
    });

    it.each(["random", "partiallySorted"] as const)(
      "should be reproducible for %s order",
      (order) => {
        expect(applyDataOrder(keys, order, 2026)).toEqual(
          applyDataOrder(keys, order, 2026),
        );
      },
    );

    it("should not modify the original keys", () => {
      const original = [30, 10, 20];

      applyDataOrder(original, "sorted");
      applyDataOrder(original, "random");
      applyDataOrder(original, "partiallySorted");

      expect(original).toEqual([30, 10, 20]);
    });

    it("should handle empty datasets", () => {
      expect(applyDataOrder([], "sorted")).toEqual([]);
      expect(applyDataOrder([], "random")).toEqual([]);
      expect(applyDataOrder([], "partiallySorted")).toEqual([]);
    });
  });

  describe("generateMissingKeys", () => {
    const keys = [10, 20, 30, 40, 50];
    const min = 10;
    const max = 50;

    it.each(["belowMin", "withinRange", "aboveMax", "mixed"] as const)(
      "should generate unique missing keys for %s scenario",
      (scenario) => {
        const missing = generateMissingKeys(keys, scenario, 10);

        expect(missing).toHaveLength(10);
        expect(new Set(missing).size).toBe(10);

        expect(missing.every((key) => !keys.includes(key))).toBe(true);
      },
    );

    it("should generate keys below the minimum", () => {
      const missing = generateMissingKeys(keys, "belowMin", 10);

      expect(missing.every((key) => key < min)).toBe(true);
    });

    it("should generate keys above the maximum", () => {
      const missing = generateMissingKeys(keys, "aboveMax", 10);

      expect(missing.every((key) => key > max)).toBe(true);
    });

    it("should generate missing keys within the existing range", () => {
      const missing = generateMissingKeys(keys, "withinRange", 10);

      expect(missing.every((key) => key > min && key < max)).toBe(true);
    });

    it("should distribute mixed keys equally when count is divisible by three", () => {
      const missing = generateMissingKeys(keys, "mixed", 9);

      expect(missing.filter((key) => key < min)).toHaveLength(3);

      expect(missing.filter((key) => key > min && key < max)).toHaveLength(3);

      expect(missing.filter((key) => key > max)).toHaveLength(3);
    });

    it("should assign the remaining mixed keys to the internal range", () => {
      const missing = generateMissingKeys(keys, "mixed", 10);

      expect(missing.filter((key) => key < min)).toHaveLength(3);

      expect(missing.filter((key) => key > min && key < max)).toHaveLength(4);

      expect(missing.filter((key) => key > max)).toHaveLength(3);
    });

    it.each(["belowMin", "withinRange", "aboveMax", "mixed"] as const)(
      "should be reproducible for %s scenario",
      (scenario) => {
        expect(generateMissingKeys(keys, scenario, 10, 2026)).toEqual(
          generateMissingKeys(keys, scenario, 10, 2026),
        );
      },
    );

    it("should generate different sequences for different seeds", () => {
      expect(generateMissingKeys(keys, "mixed", 10, 2026)).not.toEqual(
        generateMissingKeys(keys, "mixed", 10, 2027),
      );
    });

    it("should use the number of existing keys as the default count", () => {
      expect(generateMissingKeys(keys, "mixed")).toHaveLength(keys.length);
    });

    it("should not modify existing keys", () => {
      const original = [30, 10, 50, 20, 40];

      generateMissingKeys(original, "mixed", 10);

      expect(original).toEqual([30, 10, 50, 20, 40]);
    });

    it("should handle zero requested keys", () => {
      expect(generateMissingKeys(keys, "mixed", 0)).toEqual([]);
      expect(generateMissingKeys([], "mixed", 0)).toEqual([]);
    });

    it("should reject an empty dataset with a positive count", () => {
      expect(() => generateMissingKeys([], "mixed", 10)).toThrow(RangeError);
    });

    it("should reject insufficient missing keys within the range", () => {
      expect(() => generateMissingKeys([1, 2, 3], "withinRange", 3)).toThrow(
        RangeError,
      );
    });

    it("should reject mixed generation when no internal gaps exist", () => {
      expect(() => generateMissingKeys([1, 2, 3], "mixed", 3)).toThrow(
        RangeError,
      );
    });

    it("should reject duplicate existing keys", () => {
      expect(() => generateMissingKeys([10, 10, 20], "mixed", 3)).toThrow(
        RangeError,
      );
    });

    it.each([NaN, Infinity, -Infinity, 1.5])(
      "should reject invalid existing key %s",
      (key) => {
        expect(() => generateMissingKeys([10, key, 30], "mixed", 3)).toThrow(
          RangeError,
        );
      },
    );

    it.each([-1, 1.5, NaN, Infinity])(
      "should reject invalid count %s",
      (count) => {
        expect(() => generateMissingKeys(keys, "mixed", count)).toThrow(
          RangeError,
        );
      },
    );

    it("should reject keys exceeding the upper safe integer boundary", () => {
      expect(() =>
        generateMissingKeys([Number.MAX_SAFE_INTEGER], "aboveMax", 1),
      ).toThrow(RangeError);
    });

    it("should reject keys exceeding the lower safe integer boundary", () => {
      expect(() =>
        generateMissingKeys([Number.MIN_SAFE_INTEGER], "belowMin", 1),
      ).toThrow(RangeError);
    });
  });

  describe("generateBenchmarkSequences", () => {
    const size = 1000;

    it("should generate the correct number of keys for every operation", () => {
      const sequences = generateBenchmarkSequences(
        size,
        "random",
        "sparseRandom",
        "mixed",
      );

      expect(sequences.insertion).toHaveLength(size);
      expect(sequences.successfulSearch).toHaveLength(size);
      expect(sequences.unsuccessfulSearch).toHaveLength(size);
      expect(sequences.deletion).toHaveLength(size);
    });

    it("should use the same keys for insertion, successful search and deletion", () => {
      const sequences = generateBenchmarkSequences(
        size,
        "random",
        "sparseRandom",
        "mixed",
      );

      const expected = [...sequences.insertion].sort((a, b) => a - b);

      expect([...sequences.successfulSearch].sort((a, b) => a - b)).toEqual(
        expected,
      );

      expect([...sequences.deletion].sort((a, b) => a - b)).toEqual(expected);
    });

    it("should not include existing keys in unsuccessful search", () => {
      const sequences = generateBenchmarkSequences(
        size,
        "random",
        "sparseRandom",
        "mixed",
      );

      const existing = new Set(sequences.insertion);

      expect(
        sequences.unsuccessfulSearch.every((key) => !existing.has(key)),
      ).toBe(true);
    });

    it("should preserve operation sequences across different insertion orders", () => {
      const sorted = generateBenchmarkSequences(
        size,
        "sorted",
        "sparseRandom",
        "mixed",
      );

      const random = generateBenchmarkSequences(
        size,
        "random",
        "sparseRandom",
        "mixed",
      );

      const partiallySorted = generateBenchmarkSequences(
        size,
        "partiallySorted",
        "sparseRandom",
        "mixed",
      );

      for (const sequences of [random, partiallySorted]) {
        expect([...sequences.insertion].sort((a, b) => a - b)).toEqual(
          sorted.insertion,
        );

        expect(sequences.successfulSearch).toEqual(sorted.successfulSearch);

        expect(sequences.unsuccessfulSearch).toEqual(sorted.unsuccessfulSearch);

        expect(sequences.deletion).toEqual(sorted.deletion);
      }
    });

    it("should generate the expected mixed distribution", () => {
      const sequences = generateBenchmarkSequences(
        size,
        "random",
        "sparseRandom",
        "mixed",
      );

      const min = Math.min(...sequences.insertion);
      const max = Math.max(...sequences.insertion);
      const missing = sequences.unsuccessfulSearch;

      expect(missing.filter((key) => key < min)).toHaveLength(333);

      expect(missing.filter((key) => key > min && key < max)).toHaveLength(334);

      expect(missing.filter((key) => key > max)).toHaveLength(333);
    });

    it("should be reproducible with the same seed", () => {
      expect(
        generateBenchmarkSequences(
          size,
          "random",
          "sparseRandom",
          "mixed",
          2026,
        ),
      ).toEqual(
        generateBenchmarkSequences(
          size,
          "random",
          "sparseRandom",
          "mixed",
          2026,
        ),
      );
    });

    it("should support sequential keys with aboveMax scenario", () => {
      const sequences = generateBenchmarkSequences(
        5,
        "sorted",
        "sequential",
        "aboveMax",
      );

      expect(sequences.insertion).toEqual([1, 2, 3, 4, 5]);

      expect([...sequences.unsuccessfulSearch].sort((a, b) => a - b)).toEqual([
        6, 7, 8, 9, 10,
      ]);
    });

    it("should reject incompatible distribution and search scenario", () => {
      expect(() =>
        generateBenchmarkSequences(size, "random", "sequential", "mixed"),
      ).toThrow(RangeError);
    });

    it("should handle empty datasets", () => {
      expect(
        generateBenchmarkSequences(0, "random", "sparseRandom", "mixed"),
      ).toEqual({
        insertion: [],
        successfulSearch: [],
        unsuccessfulSearch: [],
        deletion: [],
      });
    });
  });
});
