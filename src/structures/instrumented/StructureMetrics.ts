import type { DataStructure } from "../DataStructure";

export interface StructureMetrics {
  rotations: number;
  collisions: number;
  rehashes: number;
  rehashedNodes: number;
  chainVisits: number;
}

export interface InstrumentedDataStructure extends DataStructure {
  getMetrics(): StructureMetrics;
  resetMetrics(): void;
}

export function createEmptyMetrics(): StructureMetrics {
  return {
    rotations: 0,
    collisions: 0,
    rehashes: 0,
    rehashedNodes: 0,
    chainVisits: 0,
  };
}
