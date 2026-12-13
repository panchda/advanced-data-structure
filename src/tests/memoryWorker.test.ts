import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  runMemoryWorker,
  type MemoryWorkerConfiguration,
} from "../benchmarks/memoryWorker";

import { STRUCTURES } from "../benchmarks/benchmarkConfig";

import { generateKeys, applyDataOrder } from "../benchmarks/dataGenerator";

import { measureMemory } from "../benchmarks/measureMemory";

import { getMemoryInstanceCount } from "../benchmarks/memoryBenchmarkConfig";

vi.mock("../benchmarks/benchmarkConfig", () => ({
  STRUCTURES: [
    {
      name: "AVL Tree",
      create: vi.fn(),
    },
    {
      name: "Splay Tree",
      create: vi.fn(),
    },
    {
      name: "Hash Table",
      create: vi.fn(),
    },
  ],
}));

vi.mock("../benchmarks/dataGenerator", () => ({
  generateKeys: vi.fn(),
  applyDataOrder: vi.fn(),
}));

vi.mock("../benchmarks/measureMemory", () => ({
  measureMemory: vi.fn(),
}));

vi.mock("../benchmarks/memoryBenchmarkConfig", () => ({
  getMemoryInstanceCount: vi.fn(),
}));

const mockedGenerateKeys = vi.mocked(generateKeys);
const mockedApplyDataOrder = vi.mocked(applyDataOrder);
const mockedMeasureMemory = vi.mocked(measureMemory);
const mockedGetMemoryInstanceCount = vi.mocked(getMemoryInstanceCount);

describe("Memory worker", () => {
  const configuration: MemoryWorkerConfiguration = {
    structure: "AVL Tree",
    size: 1000,
    order: "sorted",
    distribution: "sparseRandom",
    seed: 2026,
    warmupRuns: 1,
  };

  const keys = [30, 10, 20];
  const insertion = [10, 20, 30];

  function createMockStructure() {
    return {
      insert: vi.fn(),
      search: vi.fn(() => false),
      delete: vi.fn(() => false),
    };
  }

  beforeEach(() => {
    vi.resetAllMocks();

    mockedGenerateKeys.mockReturnValue(keys);
    mockedApplyDataOrder.mockReturnValue(insertion);
    mockedGetMemoryInstanceCount.mockReturnValue(3);

    for (const structure of STRUCTURES) {
      vi.mocked(structure.create).mockImplementation(createMockStructure);
    }

    mockedMeasureMemory.mockImplementation((create) => {
      create();

      return {
        before: 1000,
        after: 2500,
        difference: 1500,
      };
    });
  });

  it.each(["AVL Tree", "Splay Tree", "Hash Table"])(
    "should create the selected structure: %s",
    (structureName) => {
      runMemoryWorker({
        ...configuration,
        structure: structureName,
      });

      for (const structure of STRUCTURES) {
        if (structure.name === structureName) {
          expect(structure.create).toHaveBeenCalledTimes(4);
        } else {
          expect(structure.create).not.toHaveBeenCalled();
        }
      }
    },
  );

  it("should reject an unknown structure", () => {
    expect(() =>
      runMemoryWorker({
        ...configuration,
        structure: "Unknown",
      }),
    ).toThrow("Unknown structure: Unknown");

    expect(mockedMeasureMemory).not.toHaveBeenCalled();
  });

  it("should generate keys using configured parameters", () => {
    runMemoryWorker(configuration);

    expect(mockedGenerateKeys).toHaveBeenCalledExactlyOnceWith(
      configuration.size,
      configuration.distribution,
      configuration.seed,
    );
  });

  it("should apply the configured data order", () => {
    runMemoryWorker(configuration);

    expect(mockedApplyDataOrder).toHaveBeenCalledExactlyOnceWith(
      keys,
      configuration.order,
      configuration.seed + 1,
    );
  });

  it("should calculate the instance count using dataset size", () => {
    runMemoryWorker(configuration);

    expect(mockedGetMemoryInstanceCount).toHaveBeenCalledExactlyOnceWith(
      configuration.size,
    );
  });

  it("should create the configured number of measured instances", () => {
    mockedGetMemoryInstanceCount.mockReturnValue(5);

    runMemoryWorker({
      ...configuration,
      warmupRuns: 0,
    });

    expect(STRUCTURES[0].create).toHaveBeenCalledTimes(5);
  });

  it("should create a fresh structure for every instance", () => {
    const instances = new Set<unknown>();

    vi.mocked(STRUCTURES[0].create).mockImplementation(() => {
      const instance = createMockStructure();

      instances.add(instance);

      return instance;
    });

    runMemoryWorker(configuration);

    expect(instances.size).toBe(4);
  });

  it("should populate every structure with the same ordered keys", () => {
    const instances: ReturnType<typeof createMockStructure>[] = [];

    vi.mocked(STRUCTURES[0].create).mockImplementation(() => {
      const instance = createMockStructure();

      instances.push(instance);

      return instance;
    });

    runMemoryWorker(configuration);

    expect(instances).toHaveLength(4);

    for (const instance of instances) {
      expect(instance.insert.mock.calls).toEqual([[10], [20], [30]]);
    }
  });

  it("should execute the configured number of warm-up runs", () => {
    runMemoryWorker({
      ...configuration,
      warmupRuns: 2,
    });

    expect(STRUCTURES[0].create).toHaveBeenCalledTimes(5);
    expect(mockedMeasureMemory).toHaveBeenCalledTimes(1);
  });

  it("should execute warm-up runs before memory measurement", () => {
    mockedMeasureMemory.mockImplementation((create) => {
      expect(STRUCTURES[0].create).toHaveBeenCalledTimes(1);

      create();

      expect(STRUCTURES[0].create).toHaveBeenCalledTimes(4);

      return {
        before: 1000,
        after: 2500,
        difference: 1500,
      };
    });

    runMemoryWorker(configuration);
  });

  it("should allow disabling warm-up runs", () => {
    runMemoryWorker({
      ...configuration,
      warmupRuns: 0,
    });

    expect(STRUCTURES[0].create).toHaveBeenCalledTimes(3);
  });

  it("should return all measured instances from the callback", () => {
    mockedMeasureMemory.mockImplementation((create) => {
      const instances = create();

      expect(instances).toHaveLength(3);

      expect(instances).toEqual(
        vi
          .mocked(STRUCTURES[0].create)
          .mock.results.slice(1)
          .map((result) => result.value),
      );

      return {
        before: 1000,
        after: 2500,
        difference: 1500,
      };
    });

    runMemoryWorker(configuration);
  });

  it("should measure memory exactly once", () => {
    runMemoryWorker(configuration);

    expect(mockedMeasureMemory).toHaveBeenCalledTimes(1);
  });

  it("should calculate memory usage per populated structure", () => {
    expect(runMemoryWorker(configuration)).toBe(500);
  });

  it("should support a single measured instance", () => {
    mockedGetMemoryInstanceCount.mockReturnValue(1);

    expect(runMemoryWorker(configuration)).toBe(1500);
  });

  it("should preserve fractional memory measurements", () => {
    mockedMeasureMemory.mockReturnValue({
      before: 1000,
      after: 2000,
      difference: 1000,
    });

    expect(runMemoryWorker(configuration)).toBeCloseTo(1000 / 3, 10);
  });

  it("should preserve negative memory differences", () => {
    mockedMeasureMemory.mockReturnValue({
      before: 2500,
      after: 1000,
      difference: -1500,
    });

    expect(runMemoryWorker(configuration)).toBe(-500);
  });

  it("should preserve zero memory differences", () => {
    mockedMeasureMemory.mockReturnValue({
      before: 1000,
      after: 1000,
      difference: 0,
    });

    expect(runMemoryWorker(configuration)).toBe(0);
  });

  it.each([-1, 1.5, NaN, Infinity, -Infinity])(
    "should reject invalid warm-up count: %s",
    (warmupRuns) => {
      expect(() =>
        runMemoryWorker({
          ...configuration,
          warmupRuns,
        }),
      ).toThrow(RangeError);

      expect(mockedMeasureMemory).not.toHaveBeenCalled();
      expect(mockedGenerateKeys).not.toHaveBeenCalled();
    },
  );

  it("should propagate invalid dataset size errors", () => {
    mockedGetMemoryInstanceCount.mockImplementation(() => {
      throw new RangeError("Size must be a positive integer");
    });

    expect(() =>
      runMemoryWorker({
        ...configuration,
        size: 0,
      }),
    ).toThrow(RangeError);

    expect(mockedMeasureMemory).not.toHaveBeenCalled();
    expect(mockedGenerateKeys).not.toHaveBeenCalled();
  });

  it("should propagate memory measurement errors", () => {
    mockedMeasureMemory.mockImplementation(() => {
      throw new Error("Memory measurement failed");
    });

    expect(() => runMemoryWorker(configuration)).toThrow(
      "Memory measurement failed",
    );
  });
});
