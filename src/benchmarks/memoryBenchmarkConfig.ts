export const MEMORY_TARGET_TOTAL_ELEMENTS = 100_000;

export function getMemoryInstanceCount(size: number): number {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new RangeError("Size must be a positive integer");
  }

  return Math.max(1, Math.ceil(MEMORY_TARGET_TOTAL_ELEMENTS / size));
}
