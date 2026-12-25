import { HashTable } from "../hash/HashTable";

import {
  createEmptyMetrics,
  type StructureMetrics,
  type InstrumentedDataStructure,
} from "./StructureMetrics";

export class InstrumentedHashTable
  extends HashTable
  implements InstrumentedDataStructure
{
  private metrics = createEmptyMetrics();

  private countChainVisits(key: number): void {
    const index = this.hash(key);

    let current = this.buckets[index];

    while (current !== null) {
      this.metrics.chainVisits++;

      if (current.key === key) {
        break;
      }

      current = current.next;
    }
  }

  public override insert(key: number): void {
    if (!Number.isSafeInteger(key)) {
      super.insert(key);
      return;
    }

    const index = this.hash(key);
    const bucketOccupied = this.buckets[index] !== null;
    const previousSize = this.getSize();

    this.countChainVisits(key);

    super.insert(key);

    // Count collisions only when a new key is inserted.
    if (bucketOccupied && this.getSize() > previousSize) {
      this.metrics.collisions++;
    }
  }

  public override search(key: number): boolean {
    if (Number.isSafeInteger(key)) {
      this.countChainVisits(key);
    }

    return super.search(key);
  }

  public override delete(key: number): boolean {
    if (Number.isSafeInteger(key)) {
      this.countChainVisits(key);
    }

    return super.delete(key);
  }

  protected override rehash(): void {
    const relocatedNodes = this.getSize();

    super.rehash();

    this.metrics.rehashes++;
    this.metrics.rehashedNodes += relocatedNodes;
  }

  public getMetrics(): StructureMetrics {
    return { ...this.metrics };
  }

  public resetMetrics(): void {
    this.metrics = createEmptyMetrics();
  }
}
