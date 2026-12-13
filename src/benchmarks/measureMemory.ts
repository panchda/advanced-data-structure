export interface MemoryMeasurement {
  before: number;
  after: number;
  difference: number;
}

const memoryHolder = globalThis as typeof globalThis & {
  measuredStructure?: unknown;
};

export function measureMemory<T>(create: () => T): MemoryMeasurement {
  const gc = globalThis.gc;

  if (typeof gc !== "function") {
    throw new Error(
      "Garbage collection is unavailable. Run Node.js with --expose-gc",
    );
  }

  gc();

  const before = process.memoryUsage().heapUsed;

  try {
    const value = create();

    if (value === undefined || value === null) {
      throw new Error("Measured value must not be null or undefined");
    }

    // Keep the measured structure reachable during GC.
    memoryHolder.measuredStructure = value;

    gc();

    const after = process.memoryUsage().heapUsed;

    return {
      before,
      after,
      difference: after - before,
    };
  } finally {
    // Release the reference after the measurement.
    delete memoryHolder.measuredStructure;
  }
}
