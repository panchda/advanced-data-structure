import { SplayTree } from "../splay/SplayTree";
import type { SplayNode } from "../splay/SplayNode";

import {
  createEmptyMetrics,
  type StructureMetrics,
  type InstrumentedDataStructure,
} from "./StructureMetrics";

export class InstrumentedSplayTree
  extends SplayTree
  implements InstrumentedDataStructure
{
  private metrics = createEmptyMetrics();

  protected override rotateRight(node: SplayNode): SplayNode {
    this.metrics.rotations++;

    return super.rotateRight(node);
  }

  protected override rotateLeft(node: SplayNode): SplayNode {
    this.metrics.rotations++;

    return super.rotateLeft(node);
  }

  public getMetrics(): StructureMetrics {
    return { ...this.metrics };
  }

  public resetMetrics(): void {
    this.metrics = createEmptyMetrics();
  }
}
