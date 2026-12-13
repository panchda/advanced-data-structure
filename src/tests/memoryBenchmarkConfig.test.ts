import { describe, expect, it } from "vitest";

import {
  getMemoryInstanceCount,
  MEMORY_TARGET_TOTAL_ELEMENTS,
} from "../benchmarks/memoryBenchmarkConfig";

describe("Memory benchmark configuration", () => {
  it("should define the target total number of elements", () => {
    expect(MEMORY_TARGET_TOTAL_ELEMENTS).toBe(100_000);
  });

  it.each([
    [1_000, 100],
    [10_000, 10],
    [50_000, 2],
    [100_000, 1],
  ])(
    "should return the correct instance count for size %i",
    (size, expected) => {
      expect(getMemoryInstanceCount(size)).toBe(expected);
    },
  );

  it("should return at least one instance for large datasets", () => {
    expect(getMemoryInstanceCount(200_000)).toBe(1);
  });

  it("should round the instance count up", () => {
    expect(getMemoryInstanceCount(30_000)).toBe(4);
  });

  it.each([0, -1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "should reject invalid dataset size: %s",
    (size) => {
      expect(() => getMemoryInstanceCount(size)).toThrow(RangeError);
    },
  );
});
