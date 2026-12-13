import { afterEach, describe, expect, it, vi } from "vitest";

import { measureMemory } from "../benchmarks/measureMemory";

function mockMemoryUsage(before: number, after: number) {
  const memoryUsage = process.memoryUsage();

  return vi
    .spyOn(process, "memoryUsage")
    .mockReturnValueOnce({
      ...memoryUsage,
      heapUsed: before,
    })
    .mockReturnValueOnce({
      ...memoryUsage,
      heapUsed: after,
    });
}

describe("Memory measurement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should calculate the difference in heap usage", () => {
    vi.stubGlobal("gc", vi.fn());

    mockMemoryUsage(1_000, 1_500);

    const result = measureMemory(() => ({ key: 10 }));

    expect(result).toEqual({
      before: 1_000,
      after: 1_500,
      difference: 500,
    });
  });

  it("should trigger garbage collection twice", () => {
    const gc = vi.fn();

    vi.stubGlobal("gc", gc);

    mockMemoryUsage(1_000, 1_500);

    measureMemory(() => ({ key: 10 }));

    expect(gc).toHaveBeenCalledTimes(2);
  });

  it("should execute the creation callback exactly once", () => {
    vi.stubGlobal("gc", vi.fn());

    mockMemoryUsage(1_000, 1_500);

    const create = vi.fn(() => ({ key: 10 }));

    measureMemory(create);

    expect(create).toHaveBeenCalledTimes(1);
  });

  it("should perform operations in the correct order", () => {
    const operations: string[] = [];

    vi.stubGlobal("gc", () => {
      operations.push("gc");
    });

    const memoryUsage = process.memoryUsage();

    vi.spyOn(process, "memoryUsage").mockImplementation(() => {
      operations.push("memoryUsage");

      return memoryUsage;
    });

    measureMemory(() => {
      operations.push("create");

      return { key: 10 };
    });

    expect(operations).toEqual([
      "gc",
      "memoryUsage",
      "create",
      "gc",
      "memoryUsage",
    ]);
  });

  it("should preserve negative memory differences", () => {
    vi.stubGlobal("gc", vi.fn());

    mockMemoryUsage(1_500, 1_000);

    const result = measureMemory(() => ({ key: 10 }));

    expect(result.difference).toBe(-500);
  });

  it("should support zero memory difference", () => {
    vi.stubGlobal("gc", vi.fn());

    mockMemoryUsage(1_000, 1_000);

    const result = measureMemory(() => ({ key: 10 }));

    expect(result.difference).toBe(0);
  });

  it("should reject unavailable garbage collection", () => {
    vi.stubGlobal("gc", undefined);

    const create = vi.fn(() => ({ key: 10 }));

    expect(() => measureMemory(create)).toThrow(
      "Garbage collection is unavailable",
    );

    expect(create).not.toHaveBeenCalled();
  });

  it.each([null, undefined])(
    "should reject an invalid measured value: %s",
    (value) => {
      vi.stubGlobal("gc", vi.fn());

      mockMemoryUsage(1_000, 1_500);

      expect(() => measureMemory(() => value)).toThrow(
        "Measured value must not be null or undefined",
      );
    },
  );

  it("should propagate errors from the creation callback", () => {
    vi.stubGlobal("gc", vi.fn());

    mockMemoryUsage(1_000, 1_500);

    expect(() =>
      measureMemory(() => {
        throw new Error("Creation failed");
      }),
    ).toThrow("Creation failed");
  });
});
