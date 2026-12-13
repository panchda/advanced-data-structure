import { describe, expect, it } from "vitest";
import { HashNode } from "../structures/hash/HashNode";
import { HashTable } from "../structures/hash/HashTable";

describe("HashTable", () => {
  describe("HashNode", () => {
    it("should initialize a node with a key and null next reference", () => {
      const node = new HashNode(10);

      expect(node.key).toBe(10);
      expect(node.next).toBeNull();
    });
  });

  describe("initialization", () => {
    it("should initialize with default capacity", () => {
      const table = new HashTable();

      expect(table.getCapacity()).toBe(16);
      expect(table.getSize()).toBe(0);
    });

    it("should support a custom initial capacity", () => {
      const table = new HashTable(32);

      expect(table.getCapacity()).toBe(32);
      expect(table.getSize()).toBe(0);
    });

    it.each([0, -1, 1.5, NaN, Infinity])(
      "should reject invalid initial capacity: %s",
      (capacity) => {
        expect(() => new HashTable(capacity)).toThrow(
          "Initial capacity must be a positive integer",
        );
      },
    );
  });

  describe("insert", () => {
    it("should insert a single key", () => {
      const table = new HashTable();

      table.insert(10);

      expect(table.getSize()).toBe(1);
    });

    it("should insert multiple keys", () => {
      const table = new HashTable();

      [10, 20, 30, 40].forEach((key) => table.insert(key));

      expect(table.getSize()).toBe(4);
    });

    it("should ignore duplicate keys", () => {
      const table = new HashTable();

      table.insert(10);
      table.insert(10);
      table.insert(10);

      expect(table.getSize()).toBe(1);
    });

    it("should handle hash collisions", () => {
      const table = new HashTable();

      // All keys map to bucket 5 with capacity 16
      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.getSize()).toBe(3);
      expect(table.getCapacity()).toBe(16);
    });

    it("should support negative keys", () => {
      const table = new HashTable();

      [-1, -17, -33].forEach((key) => table.insert(key));

      expect(table.getSize()).toBe(3);
    });

    it.each([1.5, NaN, Infinity, -Infinity])(
      "should reject invalid key: %s",
      (key) => {
        const table = new HashTable();

        expect(() => table.insert(key)).toThrow("Key must be a safe integer");
      },
    );
  });

  describe("search", () => {
    it("should return false when searching an empty table", () => {
      const table = new HashTable();

      expect(table.search(10)).toBe(false);
    });

    it("should find an existing key", () => {
      const table = new HashTable();

      table.insert(10);

      expect(table.search(10)).toBe(true);
    });

    it("should find multiple inserted keys", () => {
      const table = new HashTable();

      [10, 20, 30, 40].forEach((key) => table.insert(key));

      for (const key of [10, 20, 30, 40]) {
        expect(table.search(key)).toBe(true);
      }
    });

    it("should return false for a missing key", () => {
      const table = new HashTable();

      [10, 20, 30].forEach((key) => table.insert(key));

      expect(table.search(99)).toBe(false);
    });

    it("should find keys in the same collision chain", () => {
      const table = new HashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.search(5)).toBe(true);
      expect(table.search(21)).toBe(true);
      expect(table.search(37)).toBe(true);
      expect(table.search(53)).toBe(false);
    });

    it("should support searching negative keys", () => {
      const table = new HashTable();

      [-1, -17, -33].forEach((key) => table.insert(key));

      expect(table.search(-1)).toBe(true);
      expect(table.search(-17)).toBe(true);
      expect(table.search(-33)).toBe(true);
      expect(table.search(-49)).toBe(false);
    });

    it.each([1.5, NaN, Infinity, -Infinity])(
      "should return false for invalid key: %s",
      (key) => {
        const table = new HashTable();

        expect(table.search(key)).toBe(false);
      },
    );
  });

  describe("delete", () => {
    it("should return false when deleting from an empty table", () => {
      const table = new HashTable();

      expect(table.delete(10)).toBe(false);
      expect(table.getSize()).toBe(0);
    });

    it("should delete an existing key", () => {
      const table = new HashTable();

      table.insert(10);

      expect(table.delete(10)).toBe(true);
      expect(table.search(10)).toBe(false);
      expect(table.getSize()).toBe(0);
    });

    it("should delete the first node in a collision chain", () => {
      const table = new HashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.delete(37)).toBe(true);
      expect(table.search(37)).toBe(false);
      expect(table.search(21)).toBe(true);
      expect(table.search(5)).toBe(true);
      expect(table.getSize()).toBe(2);
    });

    it("should delete a middle node in a collision chain", () => {
      const table = new HashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.delete(21)).toBe(true);
      expect(table.search(37)).toBe(true);
      expect(table.search(21)).toBe(false);
      expect(table.search(5)).toBe(true);
      expect(table.getSize()).toBe(2);
    });

    it("should delete the last node in a collision chain", () => {
      const table = new HashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.delete(5)).toBe(true);
      expect(table.search(37)).toBe(true);
      expect(table.search(21)).toBe(true);
      expect(table.search(5)).toBe(false);
      expect(table.getSize()).toBe(2);
    });

    it("should return false when deleting a missing key", () => {
      const table = new HashTable();

      [10, 20, 30].forEach((key) => table.insert(key));

      expect(table.delete(99)).toBe(false);
      expect(table.getSize()).toBe(3);
    });

    it("should support deleting negative keys", () => {
      const table = new HashTable();

      [-1, -17, -33].forEach((key) => table.insert(key));

      expect(table.delete(-17)).toBe(true);
      expect(table.search(-17)).toBe(false);
      expect(table.search(-1)).toBe(true);
      expect(table.search(-33)).toBe(true);
    });

    it("should allow reinserting a deleted key", () => {
      const table = new HashTable();

      table.insert(10);
      expect(table.delete(10)).toBe(true);

      table.insert(10);

      expect(table.search(10)).toBe(true);
      expect(table.getSize()).toBe(1);
    });

    it.each([1.5, NaN, Infinity, -Infinity])(
      "should return false when deleting invalid key: %s",
      (key) => {
        const table = new HashTable();

        expect(table.delete(key)).toBe(false);
      },
    );
  });

  describe("rehashing", () => {
    it("should not resize at load factor 0.75", () => {
      const table = new HashTable();

      for (let key = 1; key <= 12; key++) {
        table.insert(key);
      }

      expect(table.getSize()).toBe(12);
      expect(table.getCapacity()).toBe(16);
    });

    it("should double capacity when load factor exceeds 0.75", () => {
      const table = new HashTable();

      for (let key = 1; key <= 13; key++) {
        table.insert(key);
      }

      expect(table.getSize()).toBe(13);
      expect(table.getCapacity()).toBe(32);
    });

    it("should preserve all keys after rehashing", () => {
      const table = new HashTable();

      for (let key = 1; key <= 20; key++) {
        table.insert(key);
      }

      expect(table.getCapacity()).toBe(32);
      expect(table.getSize()).toBe(20);

      for (let key = 1; key <= 20; key++) {
        expect(table.search(key)).toBe(true);
      }
    });

    it("should handle multiple rehashing operations", () => {
      const table = new HashTable();

      for (let key = 1; key <= 100; key++) {
        table.insert(key);
      }

      expect(table.getCapacity()).toBe(256);
      expect(table.getSize()).toBe(100);

      for (let key = 1; key <= 100; key++) {
        expect(table.search(key)).toBe(true);
      }
    });

    it("should preserve colliding keys after rehashing", () => {
      const table = new HashTable();

      [5, 21, 37, 53, 69].forEach((key) => table.insert(key));

      for (let key = 100; key < 110; key++) {
        table.insert(key);
      }

      expect(table.getCapacity()).toBe(32);

      for (const key of [5, 21, 37, 53, 69]) {
        expect(table.search(key)).toBe(true);
      }
    });

    it("should support deletion after rehashing", () => {
      const table = new HashTable();

      for (let key = 1; key <= 20; key++) {
        table.insert(key);
      }

      expect(table.delete(10)).toBe(true);
      expect(table.search(10)).toBe(false);
      expect(table.getSize()).toBe(19);

      for (let key = 1; key <= 20; key++) {
        if (key !== 10) {
          expect(table.search(key)).toBe(true);
        }
      }
    });

    it("should not resize when inserting a duplicate key", () => {
      const table = new HashTable();

      for (let key = 1; key <= 12; key++) {
        table.insert(key);
      }

      table.insert(12);

      expect(table.getSize()).toBe(12);
      expect(table.getCapacity()).toBe(16);
    });

    it("should retain capacity after deleting all keys", () => {
      const table = new HashTable();

      for (let key = 1; key <= 20; key++) {
        table.insert(key);
      }

      expect(table.getCapacity()).toBe(32);

      for (let key = 1; key <= 20; key++) {
        expect(table.delete(key)).toBe(true);
      }

      expect(table.getSize()).toBe(0);
      expect(table.getCapacity()).toBe(32);
    });
  });

  describe("large datasets", () => {
    it("should handle 10,000 sequential insertions", () => {
      const table = new HashTable();
      const count = 10_000;

      for (let key = 1; key <= count; key++) {
        table.insert(key);
      }

      expect(table.getSize()).toBe(count);
      expect(table.getCapacity()).toBe(16_384);

      for (let key = 1; key <= count; key++) {
        expect(table.search(key)).toBe(true);
      }
    });

    it("should handle 10,000 negative keys", () => {
      const table = new HashTable();
      const count = 10_000;

      for (let key = 1; key <= count; key++) {
        table.insert(-key);
      }

      expect(table.getSize()).toBe(count);

      for (let key = 1; key <= count; key++) {
        expect(table.search(-key)).toBe(true);
      }
    });

    it("should preserve keys after multiple resizes and deletions", () => {
      const table = new HashTable();
      const count = 10_000;

      for (let key = 1; key <= count; key++) {
        table.insert(key);
      }

      for (let key = 2; key <= count; key += 2) {
        expect(table.delete(key)).toBe(true);
      }

      expect(table.getSize()).toBe(count / 2);

      for (let key = 1; key <= count; key++) {
        expect(table.search(key)).toBe(key % 2 !== 0);
      }
    });

    it("should handle repeated insertions and deletions", () => {
      const table = new HashTable();

      for (let cycle = 0; cycle < 5; cycle++) {
        for (let key = 1; key <= 1_000; key++) {
          table.insert(key);
        }

        expect(table.getSize()).toBe(1_000);

        for (let key = 1; key <= 1_000; key++) {
          expect(table.delete(key)).toBe(true);
        }

        expect(table.getSize()).toBe(0);
      }
    });
  });
});
