export interface StatisticsSummary {
  count: number;
  mean: number;
  median: number;
  standardDeviation: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
}

function validateValues(values: number[], operation: string): void {
  if (values.length === 0) {
    throw new Error(`Cannot calculate ${operation} of an empty array`);
  }

  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error(`Cannot calculate ${operation} of non-finite values`);
  }
}

export function median(values: number[]): number {
  validateValues(values, "median");

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

export function mean(values: number[]): number {
  validateValues(values, "mean");

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values: number[]): number {
  validateValues(values, "standard deviation");

  if (values.length < 2) {
    throw new Error("Sample standard deviation requires at least two values");
  }

  const average = mean(values);

  const squaredDifferences = values.reduce(
    (sum, value) => sum + (value - average) ** 2,
    0,
  );

  return Math.sqrt(squaredDifferences / (values.length - 1));
}

export function quantile(values: number[], probability: number): number {
  validateValues(values, "quantile");

  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new RangeError("Quantile probability must be between 0 and 1");
  }

  const sorted = [...values].sort((a, b) => a - b);

  const position = (sorted.length - 1) * probability;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  const fraction = position - lowerIndex;

  return (
    sorted[lowerIndex] + fraction * (sorted[upperIndex] - sorted[lowerIndex])
  );
}

export function summarize(values: number[]): StatisticsSummary {
  validateValues(values, "statistics");

  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);

  return {
    count: values.length,
    mean: mean(values),
    median: median(values),
    standardDeviation: standardDeviation(values),
    min: values.reduce((min, value) => Math.min(min, value)),
    max: values.reduce((max, value) => Math.max(max, value)),
    q1,
    q3,
    iqr: q3 - q1,
  };
}
