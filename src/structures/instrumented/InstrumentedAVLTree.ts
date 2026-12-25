import { AVLTree } from "../avl/AVLTree";
import type { AVLNode } from "../avl/AVLNode";

import {
  createEmptyMetrics,
  type StructureMetrics,
  type InstrumentedDataStructure,
} from "./StructureMetrics";

export class InstrumentedAVLTree
  extends AVLTree
  implements InstrumentedDataStructure
{
  private metrics = createEmptyMetrics();

  protected override rotateRight(node: AVLNode): AVLNode {
    this.metrics.rotations++;

    return super.rotateRight(node);
  }

  protected override rotateLeft(node: AVLNode): AVLNode {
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
