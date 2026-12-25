import {
  DEFAULT_SEED,
  generateKeys,
  applyDataOrder,
  shuffle,
} from "./dataGenerator";

export interface LocalitySequences {
  insertion: number[];
  repeatedSearch: number[][];
  distinctSearch: number[][];
}

export function generateLocalitySequences(
  size: number,
  hotKeyCount: number,
  rounds: number,
  seed: number = DEFAULT_SEED,
): LocalitySequences {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new RangeError("Size must be a positive integer");
  }

  if (!Number.isSafeInteger(hotKeyCount) || hotKeyCount <= 0) {
    throw new RangeError("Hot key count must be a positive integer");
  }

  if (!Number.isSafeInteger(rounds) || rounds < 2) {
    throw new RangeError(
      "Rounds must be an integer greater than or equal to 2",
    );
  }

  if (hotKeyCount > Math.floor(size / rounds)) {
    throw new RangeError(
      "Not enough unique keys for the distinct search scenario",
    );
  }

  const keys = generateKeys(size, "sparseRandom", seed);

  const insertion = applyDataOrder(keys, "random", seed + 1);

  const searchKeys = shuffle(keys, seed + 2);

  const hotKeys = searchKeys.slice(0, hotKeyCount);

  const repeatedSearch = Array.from({ length: rounds }, (_, round) =>
    round === 0 ? [...hotKeys] : shuffle(hotKeys, seed + 2 + round),
  );

  const distinctSearch = Array.from({ length: rounds }, (_, round) =>
    searchKeys.slice(round * hotKeyCount, (round + 1) * hotKeyCount),
  );

  return {
    insertion,
    repeatedSearch,
    distinctSearch,
  };
}
