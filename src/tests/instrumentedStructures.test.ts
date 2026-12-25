import { describe, expect, it } from "vitest";

import { InstrumentedAVLTree } from "../structures/instrumented/InstrumentedAVLTree";
import { InstrumentedSplayTree } from "../structures/instrumented/InstrumentedSplayTree";
import { InstrumentedHashTable } from "../structures/instrumented/InstrumentedHashTable";
import { createEmptyMetrics } from "../structures/instrumented/StructureMetrics";

describe("Instrumented data structures", () => {
  describe("InstrumentedAVLTree", () => {
    it.each([
      { rotation: "LL", keys: [30, 20, 10], expected: 1 },
      { rotation: "RR", keys: [10, 20, 30], expected: 1 },
      { rotation: "LR", keys: [30, 10, 20], expected: 2 },
      { rotation: "RL", keys: [10, 30, 20], expected: 2 },
    ])("should count rotations for $rotation", ({ keys, expected }) => {
      const tree = new InstrumentedAVLTree();

      keys.forEach((key) => tree.insert(key));

      expect(tree.getMetrics().rotations).toBe(expected);
      expect(tree.getRoot()?.key).toBe(20);
    });

    it("should not perform rotations during search", () => {
      const tree = new InstrumentedAVLTree();

      [10, 20, 30].forEach((key) => tree.insert(key));

      tree.resetMetrics();

      expect(tree.search(10)).toBe(true);
      expect(tree.search(99)).toBe(false);

      expect(tree.getMetrics().rotations).toBe(0);
    });

    it("should count rotations during deletion", () => {
      const tree = new InstrumentedAVLTree();

      [20, 10, 30, 40].forEach((key) => tree.insert(key));

      tree.resetMetrics();

      expect(tree.delete(10)).toBe(true);

      expect(tree.getMetrics().rotations).toBe(1);
      expect(tree.getRoot()?.key).toBe(30);
    });
  });

  describe("InstrumentedSplayTree", () => {
    it("should count a single Zig rotation", () => {
      const tree = new InstrumentedSplayTree();

      [10, 20, 30].forEach((key) => tree.insert(key));

      tree.resetMetrics();

      expect(tree.search(20)).toBe(true);
      expect(tree.getMetrics().rotations).toBe(1);
      expect(tree.getRoot()?.key).toBe(20);
    });

    it.each([
      {
        rotation: "Zig-Zig LL",
        keys: [10, 20, 30],
        preparation: null,
        target: 10,
      },
      {
        rotation: "Zig-Zig RR",
        keys: [30, 20, 10],
        preparation: null,
        target: 30,
      },
      {
        rotation: "Zig-Zag RL",
        keys: [10, 20, 30, 40],
        preparation: 10,
        target: 20,
      },
      {
        rotation: "Zig-Zag LR",
        keys: [40, 30, 20, 10],
        preparation: 40,
        target: 30,
      },
    ])(
      "should count two elementary rotations for $rotation",
      ({ keys, preparation, target }) => {
        const tree = new InstrumentedSplayTree();

        keys.forEach((key) => tree.insert(key));

        if (preparation !== null) {
          tree.search(preparation);
        }

        tree.resetMetrics();

        expect(tree.search(target)).toBe(true);

        expect(tree.getMetrics().rotations).toBe(2);
        expect(tree.getRoot()?.key).toBe(target);
      },
    );

    it("should count rotations during unsuccessful search", () => {
      const tree = new InstrumentedSplayTree();

      [10, 20, 30].forEach((key) => tree.insert(key));

      tree.resetMetrics();

      expect(tree.search(5)).toBe(false);
      expect(tree.getMetrics().rotations).toBe(2);
      expect(tree.getRoot()?.key).toBe(10);
    });

    it("should count rotations during deletion", () => {
      const tree = new InstrumentedSplayTree();

      [10, 20, 30].forEach((key) => tree.insert(key));

      tree.resetMetrics();

      expect(tree.delete(10)).toBe(true);
      expect(tree.getMetrics().rotations).toBe(2);
    });
  });

  describe("InstrumentedHashTable", () => {
    it("should count collisions and chain visits during insertion", () => {
      const table = new InstrumentedHashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      expect(table.getMetrics().collisions).toBe(2);
      expect(table.getMetrics().chainVisits).toBe(3);
      expect(table.getSize()).toBe(3);
    });

    it("should not count duplicate insertion as a new collision", () => {
      const table = new InstrumentedHashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      table.resetMetrics();

      table.insert(21);

      expect(table.getSize()).toBe(3);
      expect(table.getMetrics().collisions).toBe(0);
      expect(table.getMetrics().chainVisits).toBe(2);
    });

    it("should count chain visits during successful and unsuccessful search", () => {
      const table = new InstrumentedHashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      table.resetMetrics();

      expect(table.search(5)).toBe(true);
      expect(table.search(53)).toBe(false);
      expect(table.search(6)).toBe(false);

      expect(table.getMetrics().chainVisits).toBe(6);
      expect(table.getMetrics().collisions).toBe(0);
    });

    it("should count chain visits during deletion", () => {
      const table = new InstrumentedHashTable();

      [5, 21, 37].forEach((key) => table.insert(key));

      table.resetMetrics();

      expect(table.delete(21)).toBe(true);
      expect(table.delete(53)).toBe(false);

      expect(table.getMetrics().chainVisits).toBe(4);
      expect(table.getSize()).toBe(2);
    });

    it("should count rehashes and relocated nodes", () => {
      const table = new InstrumentedHashTable(4);

      [1, 2, 3, 4, 5, 6, 7].forEach((key) => table.insert(key));

      expect(table.getCapacity()).toBe(16);
      expect(table.getMetrics().rehashes).toBe(2);
      expect(table.getMetrics().rehashedNodes).toBe(11);
    });

    it("should not collect metrics for invalid keys", () => {
      const table = new InstrumentedHashTable();

      expect(() => table.insert(NaN)).toThrow();
      expect(table.search(NaN)).toBe(false);
      expect(table.delete(NaN)).toBe(false);

      expect(table.getMetrics()).toEqual(createEmptyMetrics());
    });

    it("should correctly count collisions for negative keys", () => {
      const table = new InstrumentedHashTable();

      table.insert(-1);
      table.insert(15);

      expect(table.getMetrics().collisions).toBe(1);
      expect(table.getMetrics().chainVisits).toBe(1);
      expect(table.search(-1)).toBe(true);
      expect(table.search(15)).toBe(true);
    });
  });

  describe.each([
    {
      name: "InstrumentedAVLTree",
      create: () => new InstrumentedAVLTree(),
    },
    {
      name: "InstrumentedSplayTree",
      create: () => new InstrumentedSplayTree(),
    },
    {
      name: "InstrumentedHashTable",
      create: () => new InstrumentedHashTable(),
    },
  ])("$name metrics management", ({ create }) => {
    it("should reset metrics without removing stored keys", () => {
      const structure = create();

      [1, 17, 33].forEach((key) => structure.insert(key));

      structure.search(1);

      expect(
        Object.values(structure.getMetrics()).some((value) => value > 0),
      ).toBe(true);

      structure.resetMetrics();

      expect(structure.getMetrics()).toEqual(createEmptyMetrics());

      expect(structure.search(1)).toBe(true);
      expect(structure.search(17)).toBe(true);
      expect(structure.search(33)).toBe(true);
    });

    it("should return an independent metrics snapshot", () => {
      const structure = create();

      const expected = structure.getMetrics();
      const snapshot = structure.getMetrics();

      snapshot.rotations = 100;
      snapshot.collisions = 100;

      expect(structure.getMetrics()).toEqual(expected);
    });
  });
});
