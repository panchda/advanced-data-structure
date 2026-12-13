import type { BenchmarkSequences } from "./benchmarkRunner";

export type DataOrder = "random" | "sorted" | "partiallySorted";

export type KeyDistribution = "sequential" | "sparseRandom";

export type UnsuccessfulSearchScenario =
  | "belowMin"
  | "withinRange"
  | "aboveMax"
  | "mixed";

export interface OperationSequences {
  successfulSearch: number[];
  unsuccessfulSearch: number[];
  deletion: number[];
}

export const DEFAULT_SEED = 2026;
export const BLOCK_SIZE = 100;
export const KEY_RANGE_MULTIPLIER = 10;

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;

    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(
  values: readonly T[],
  seed: number = DEFAULT_SEED,
): T[] {
  const result = [...values];
  const random = mulberry32(seed);

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));

    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export function generateData(
  size: number,
  order: DataOrder,
  seed: number = DEFAULT_SEED,
): number[] {
  if (!Number.isSafeInteger(size) || size < 0) {
    throw new RangeError("Size must be a non-negative safe integer");
  }

  const keys = Array.from({ length: size }, (_, index) => index + 1);

  switch (order) {
    case "sorted":
      return keys;

    case "random":
      return shuffle(keys, seed);

    case "partiallySorted": {
      const blocks: number[][] = [];

      for (let i = 0; i < keys.length; i += BLOCK_SIZE) {
        blocks.push(keys.slice(i, i + BLOCK_SIZE));
      }

      return shuffle(blocks, seed).flat();
    }
  }
}

export function generateOperationSequences(
  size: number,
  seed = 2026,
): OperationSequences {
  if (
    !Number.isSafeInteger(size) ||
    size < 0 ||
    size > Number.MAX_SAFE_INTEGER / 2
  ) {
    throw new RangeError("Size must be a non-negative safe integer");
  }

  const existingKeys = Array.from({ length: size }, (_, index) => index + 1);

  const missingKeys = Array.from(
    { length: size },
    (_, index) => size + index + 1,
  );

  return {
    successfulSearch: shuffle(existingKeys, seed),
    unsuccessfulSearch: shuffle(missingKeys, seed + 1),
    deletion: shuffle(existingKeys, seed + 2),
  };
}

export function generateKeys(
  size: number,
  distribution: KeyDistribution,
  seed: number = DEFAULT_SEED,
): number[] {
  if (
    !Number.isSafeInteger(size) ||
    size < 0 ||
    size > Math.floor(Number.MAX_SAFE_INTEGER / KEY_RANGE_MULTIPLIER)
  ) {
    throw new RangeError(
      "Size must be a non-negative safe integer within the supported range",
    );
  }

  if (distribution === "sequential") {
    return Array.from({ length: size }, (_, index) => index + 1);
  }

  const random = mulberry32(seed);
  const keys = new Set<number>();
  const maxKey = size * KEY_RANGE_MULTIPLIER;

  while (keys.size < size) {
    const key = Math.floor(random() * maxKey) + 1;

    keys.add(key);
  }

  return [...keys].sort((a, b) => a - b);
}

export function applyDataOrder(
  keys: readonly number[],
  order: DataOrder,
  seed: number = DEFAULT_SEED,
): number[] {
  const sorted = [...keys].sort((a, b) => a - b);

  switch (order) {
    case "sorted":
      return sorted;

    case "random":
      return shuffle(sorted, seed);

    case "partiallySorted": {
      const blocks: number[][] = [];

      for (let i = 0; i < sorted.length; i += BLOCK_SIZE) {
        blocks.push(sorted.slice(i, i + BLOCK_SIZE));
      }

      return shuffle(blocks, seed).flat();
    }
  }
}

function generateWithinRangeMissingKeys(
  existingKeys: readonly number[],
  count: number,
  seed: number,
): number[] {
  if (count === 0) {
    return [];
  }

  const sorted = [...existingKeys].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];

  const availableCount = max - min + 1 - sorted.length;

  if (availableCount < count) {
    throw new RangeError(
      "Not enough missing keys within the existing key range",
    );
  }

  const existing = new Set(existingKeys);
  const candidates: number[] = [];

  for (let key = min + 1; key < max; key++) {
    if (!existing.has(key)) {
      candidates.push(key);
    }
  }

  return shuffle(candidates, seed).slice(0, count);
}

export function generateMissingKeys(
  existingKeys: readonly number[],
  scenario: UnsuccessfulSearchScenario,
  count: number = existingKeys.length,
  seed: number = DEFAULT_SEED,
): number[] {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError("Count must be a non-negative safe integer");
  }

  if (existingKeys.some((key) => !Number.isSafeInteger(key))) {
    throw new RangeError("Existing keys must be safe integers");
  }

  if (new Set(existingKeys).size !== existingKeys.length) {
    throw new RangeError("Existing keys must be unique");
  }

  if (count === 0) {
    return [];
  }

  if (existingKeys.length === 0) {
    throw new RangeError("Cannot generate missing keys for an empty dataset");
  }

  const min = existingKeys.reduce((min, key) => Math.min(min, key));

  const max = existingKeys.reduce((max, key) => Math.max(max, key));

  function belowMin(amount: number): number[] {
    if (!Number.isSafeInteger(min - amount)) {
      throw new RangeError("Generated keys exceed the safe integer range");
    }

    return Array.from({ length: amount }, (_, index) => min - index - 1);
  }

  function aboveMax(amount: number): number[] {
    if (!Number.isSafeInteger(max + amount)) {
      throw new RangeError("Generated keys exceed the safe integer range");
    }

    return Array.from({ length: amount }, (_, index) => max + index + 1);
  }

  switch (scenario) {
    case "belowMin":
      return shuffle(belowMin(count), seed);

    case "aboveMax":
      return shuffle(aboveMax(count), seed);

    case "withinRange":
      return generateWithinRangeMissingKeys(existingKeys, count, seed);

    case "mixed": {
      const belowCount = Math.floor(count / 3);
      const aboveCount = Math.floor(count / 3);
      const withinCount = count - belowCount - aboveCount;

      const missingKeys = [
        ...belowMin(belowCount),
        ...generateWithinRangeMissingKeys(existingKeys, withinCount, seed + 1),
        ...aboveMax(aboveCount),
      ];

      return shuffle(missingKeys, seed);
    }
  }
}

export function generateBenchmarkSequences(
  size: number,
  order: DataOrder,
  distribution: KeyDistribution,
  unsuccessfulSearchScenario: UnsuccessfulSearchScenario,
  seed: number = DEFAULT_SEED,
): BenchmarkSequences {
  const keys = generateKeys(size, distribution, seed);

  return {
    insertion: applyDataOrder(keys, order, seed + 1),

    successfulSearch: shuffle(keys, seed + 2),

    unsuccessfulSearch: generateMissingKeys(
      keys,
      unsuccessfulSearchScenario,
      size,
      seed + 3,
    ),

    deletion: shuffle(keys, seed + 4),
  };
}
