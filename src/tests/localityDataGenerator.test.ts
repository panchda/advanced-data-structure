import { describe, expect, it } from "vitest";
import { generateLocalitySequences } from "../benchmarks/localityDataGenerator";

describe("Locality data generator", () => {
  const size = 100;
  const hotKeyCount = 10;
  const rounds = 5;
  const seed = 2026;

  describe("generated sequences", () => {
    it("should generate the requested number of unique insertion keys", () => {
      const result = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      expect(result.insertion).toHaveLength(size);
      expect(new Set(result.insertion).size).toBe(size);
    });

    it("should use the same set of unique keys in every repeated search round", () => {
      const result = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      const expectedKeys = new Set(result.repeatedSearch[0]);

      expect(result.repeatedSearch).toHaveLength(rounds);
      expect(expectedKeys.size).toBe(hotKeyCount);

      for (const round of result.repeatedSearch) {
        expect(round).toHaveLength(hotKeyCount);
        expect(new Set(round)).toEqual(expectedKeys);
      }
    });

    it("should not repeat keys across distinct search rounds", () => {
      const result = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      expect(result.distinctSearch).toHaveLength(rounds);

      for (const round of result.distinctSearch) {
        expect(round).toHaveLength(hotKeyCount);
      }

      const allKeys = result.distinctSearch.flat();

      expect(new Set(allKeys).size).toBe(hotKeyCount * rounds);
    });

    it("should generate identical first rounds for both scenarios", () => {
      const result = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      expect(result.repeatedSearch[0]).toEqual(result.distinctSearch[0]);
    });

    it("should generate search sequences containing only existing keys", () => {
      const result = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      const existingKeys = new Set(result.insertion);

      const searchKeys = [
        ...result.repeatedSearch.flat(),
        ...result.distinctSearch.flat(),
      ];

      for (const key of searchKeys) {
        expect(existingKeys.has(key)).toBe(true);
      }
    });
  });

  describe("reproducibility", () => {
    it("should generate identical sequences for the same seed", () => {
      const first = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      const second = generateLocalitySequences(size, hotKeyCount, rounds, seed);

      expect(first).toEqual(second);
    });
  });

  describe("edge cases and validation", () => {
    it("should handle a dataset with exactly enough unique keys", () => {
      const result = generateLocalitySequences(50, 10, 5, seed);

      expect(result.distinctSearch.flat()).toHaveLength(50);
      expect(new Set(result.distinctSearch.flat()).size).toBe(50);
    });

    it.each([
      { size: 0, hotKeyCount: 10, rounds: 5 },
      { size: -1, hotKeyCount: 10, rounds: 5 },
      { size: 100.5, hotKeyCount: 10, rounds: 5 },
      { size: 100, hotKeyCount: 0, rounds: 5 },
      { size: 100, hotKeyCount: -1, rounds: 5 },
      { size: 100, hotKeyCount: 10.5, rounds: 5 },
      { size: 100, hotKeyCount: 10, rounds: 1 },
      { size: 100, hotKeyCount: 10, rounds: 2.5 },
      { size: 49, hotKeyCount: 10, rounds: 5 },
    ])(
      "should reject invalid parameters: size=$size, hotKeyCount=$hotKeyCount, rounds=$rounds",
      ({ size, hotKeyCount, rounds }) => {
        expect(() =>
          generateLocalitySequences(size, hotKeyCount, rounds, seed),
        ).toThrow(RangeError);
      },
    );
  });
});
