import { HashNode } from "./HashNode";
import type { DataStructure } from "../DataStructure";

export class HashTable implements DataStructure {
  protected buckets: (HashNode | null)[];
  private capacity: number;
  private size = 0;

  private readonly maxLoadFactor = 0.75;

  constructor(initialCapacity = 16) {
    if (!Number.isSafeInteger(initialCapacity) || initialCapacity <= 0) {
      throw new Error("Initial capacity must be a positive integer");
    }

    this.capacity = initialCapacity;
    this.buckets = Array<HashNode | null>(this.capacity).fill(null);
  }

  protected hash(key: number): number {
    return ((key % this.capacity) + this.capacity) % this.capacity;
  }

  protected rehash(): void {
    const oldBuckets = this.buckets;

    this.capacity *= 2;
    this.buckets = Array<HashNode | null>(this.capacity).fill(null);

    for (const bucket of oldBuckets) {
      let current = bucket;

      while (current !== null) {
        const next = current.next;
        const index = this.hash(current.key);

        // Move the existing node to its new bucket
        current.next = this.buckets[index] ?? null;
        this.buckets[index] = current;

        current = next;
      }
    }
  }

  public getSize(): number {
    return this.size;
  }

  public getCapacity(): number {
    return this.capacity;
  }

  public insert(key: number): void {
    if (!Number.isSafeInteger(key)) {
      throw new Error("Key must be a safe integer");
    }

    const index = this.hash(key);

    let current = this.buckets[index];

    // Ignore duplicate keys
    while (current !== null) {
      if (current.key === key) {
        return;
      }

      current = current.next;
    }

    // Insert at the beginning of the linked list
    const newNode = new HashNode(key);
    newNode.next = this.buckets[index] ?? null;

    this.buckets[index] = newNode;
    this.size++;

    if (this.size / this.capacity > this.maxLoadFactor) {
      this.rehash();
    }
  }

  public search(key: number): boolean {
    if (!Number.isSafeInteger(key)) {
      return false;
    }

    const index = this.hash(key);
    let current = this.buckets[index];

    while (current !== null) {
      if (current.key === key) {
        return true;
      }

      current = current.next;
    }

    return false;
  }

  public delete(key: number): boolean {
    if (!Number.isSafeInteger(key)) {
      return false;
    }

    const index = this.hash(key);

    let current = this.buckets[index];
    let previous: HashNode | null = null;

    while (current !== null) {
      if (current.key === key) {
        if (previous === null) {
          // Remove the first node in the chain
          this.buckets[index] = current.next;
        } else {
          // Remove a node from the middle or end
          previous.next = current.next;
        }

        this.size--;
        return true;
      }

      previous = current;
      current = current.next;
    }

    return false;
  }
}
