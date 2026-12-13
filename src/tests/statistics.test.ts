import { describe, expect, it } from "vitest";
import {
  median,
  mean,
  standardDeviation,
  quantile,
  summarize,
} from "../benchmarks/statistics";

describe("Statistics", () => {
  describe("median", () => {
    it("should calculate the median of an odd-length array", () => {
      expect(median([30, 10, 20])).toBe(20);
    });

    it("should calculate the median of an even-length array", () => {
      expect(median([10, 30, 20, 50])).toBe(25);
    });

    it("should handle a single value", () => {
      expect(median([42])).toBe(42);
    });

    it("should handle duplicate values", () => {
      expect(median([10, 10, 20, 30])).toBe(15);
    });

    it("should handle negative and decimal values", () => {
      expect(median([-2.5, 1.5, 0])).toBe(0);
    });

    it("should not modify the original array", () => {
      const values = [30, 10, 20];

      median(values);

      expect(values).toEqual([30, 10, 20]);
    });

    it("should reject an empty array", () => {
      expect(() => median([])).toThrow(
        "Cannot calculate median of an empty array",
      );
    });

    it.each([NaN, Infinity, -Infinity])(
      "should reject non-finite value %s",
      (value) => {
        expect(() => median([10, value, 20])).toThrow(
          "Cannot calculate median of non-finite values",
        );
      },
    );
  });

  describe("mean", () => {
    it("should calculate the arithmetic mean", () => {
      expect(mean([10, 20, 30])).toBe(20);
    });

    it("should handle negative and decimal values", () => {
      expect(mean([-2.5, 0, 1])).toBe(-0.5);
    });

    it("should handle a single value", () => {
      expect(mean([42])).toBe(42);
    });

    it("should reject an empty array", () => {
      expect(() => mean([])).toThrow();
    });

    it.each([NaN, Infinity, -Infinity])(
      "should reject non-finite value %s",
      (value) => {
        expect(() => mean([10, value])).toThrow();
      },
    );
  });

  describe("standardDeviation", () => {
    it("should calculate sample standard deviation", () => {
      expect(standardDeviation([2, 4, 6])).toBeCloseTo(2);
    });

    it("should return zero for identical values", () => {
      expect(standardDeviation([5, 5, 5])).toBe(0);
    });

    it("should handle negative and decimal values", () => {
      expect(standardDeviation([-1.5, 0, 1.5])).toBeCloseTo(1.5);
    });

    it("should reject a single value", () => {
      expect(() => standardDeviation([42])).toThrow();
    });

    it("should reject an empty array", () => {
      expect(() => standardDeviation([])).toThrow();
    });

    it.each([NaN, Infinity, -Infinity])(
      "should reject non-finite value %s",
      (value) => {
        expect(() => standardDeviation([10, value])).toThrow();
      },
    );
  });

  describe("quantile", () => {
    it("should calculate the first quartile", () => {
      expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
    });

    it("should calculate the third quartile", () => {
      expect(quantile([1, 2, 3, 4], 0.75)).toBe(3.25);
    });

    it("should calculate the median as the 0.5 quantile", () => {
      expect(quantile([4, 1, 3, 2], 0.5)).toBe(2.5);
    });

    it("should return minimum and maximum at boundaries", () => {
      expect(quantile([30, 10, 20], 0)).toBe(10);
      expect(quantile([30, 10, 20], 1)).toBe(30);
    });

    it("should handle a single value", () => {
      expect(quantile([42], 0.25)).toBe(42);
    });

    it("should not modify the original array", () => {
      const values = [30, 10, 20];

      quantile(values, 0.25);

      expect(values).toEqual([30, 10, 20]);
    });

    it("should reject an empty array", () => {
      expect(() => quantile([], 0.25)).toThrow();
    });

    it.each([-0.1, 1.1, NaN, Infinity, -Infinity])(
      "should reject invalid probability %s",
      (probability) => {
        expect(() => quantile([1, 2, 3], probability)).toThrow(RangeError);
      },
    );

    it.each([NaN, Infinity, -Infinity])(
      "should reject non-finite value %s",
      (value) => {
        expect(() => quantile([10, value], 0.25)).toThrow();
      },
    );
  });

  describe("summarize", () => {
    it("should calculate all statistical measures", () => {
      const result = summarize([4, 1, 3, 2]);

      expect(result.count).toBe(4);
      expect(result.mean).toBe(2.5);
      expect(result.median).toBe(2.5);
      expect(result.standardDeviation).toBeCloseTo(Math.sqrt(5 / 3));
      expect(result.min).toBe(1);
      expect(result.max).toBe(4);
      expect(result.q1).toBe(1.75);
      expect(result.q3).toBe(3.25);
      expect(result.iqr).toBe(1.5);
    });

    it("should return zero dispersion for identical values", () => {
      const result = summarize([5, 5, 5]);

      expect(result.standardDeviation).toBe(0);
      expect(result.iqr).toBe(0);
    });

    it("should not modify the original array", () => {
      const values = [30, 10, 20];

      summarize(values);

      expect(values).toEqual([30, 10, 20]);
    });

    it("should reject an empty array", () => {
      expect(() => summarize([])).toThrow();
    });

    it("should reject a single value", () => {
      expect(() => summarize([42])).toThrow();
    });

    it.each([NaN, Infinity, -Infinity])(
      "should reject non-finite value %s",
      (value) => {
        expect(() => summarize([10, value])).toThrow();
      },
    );
  });
});
