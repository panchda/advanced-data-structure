import { SplayNode } from "./SplayNode";
import type { DataStructure } from "../DataStructure";

export class SplayTree implements DataStructure {
  private root: SplayNode | null = null;

  public getRoot(): Readonly<SplayNode> | null {
    return this.root;
  }

  protected rotateRight(node: SplayNode): SplayNode {
    const newRoot = node.left!;

    node.left = newRoot.right;
    newRoot.right = node;

    return newRoot;
  }

  protected rotateLeft(node: SplayNode): SplayNode {
    const newRoot = node.right!;

    node.right = newRoot.left;
    newRoot.left = node;

    return newRoot;
  }

  private splay(root: SplayNode | null, key: number): SplayNode | null {
    type SplayFrame = {
      node: SplayNode;
      rotation: "LL" | "LR" | "RR" | "RL";
    };

    const frames: SplayFrame[] = [];

    // Traverse the tree without recursive calls.
    while (root !== null && root.key !== key) {
      if (key < root.key) {
        if (root.left === null) {
          break;
        }

        // Zig-Zig (Left-Left)
        if (key < root.left.key) {
          frames.push({ node: root, rotation: "LL" });
          root = root.left.left;
        }
        // Zig-Zag (Left-Right)
        else if (key > root.left.key) {
          frames.push({ node: root, rotation: "LR" });
          root = root.left.right;
        }
        // Zig
        else {
          root = this.rotateRight(root);
          break;
        }
      } else {
        if (root.right === null) {
          break;
        }

        // Zig-Zig (Right-Right)
        if (key > root.right.key) {
          frames.push({ node: root, rotation: "RR" });
          root = root.right.right;
        }
        // Zig-Zag (Right-Left)
        else if (key < root.right.key) {
          frames.push({ node: root, rotation: "RL" });
          root = root.right.left;
        }
        // Zig
        else {
          root = this.rotateLeft(root);
          break;
        }
      }
    }

    // Process saved frames in reverse order.
    while (frames.length > 0) {
      const { node, rotation } = frames.pop()!;
      const processedSubtree = root;

      root = node;

      switch (rotation) {
        case "LL": {
          // Restore the processed subtree.
          root.left!.left = processedSubtree;
          root = this.rotateRight(root);

          if (root.left !== null) {
            root = this.rotateRight(root);
          }

          break;
        }

        case "LR": {
          root.left!.right = processedSubtree;

          if (root.left!.right !== null) {
            root.left = this.rotateLeft(root.left!);
          }

          if (root.left !== null) {
            root = this.rotateRight(root);
          }

          break;
        }

        case "RR": {
          root.right!.right = processedSubtree;
          root = this.rotateLeft(root);

          if (root.right !== null) {
            root = this.rotateLeft(root);
          }

          break;
        }

        case "RL": {
          root.right!.left = processedSubtree;

          if (root.right!.left !== null) {
            root.right = this.rotateRight(root.right!);
          }

          if (root.right !== null) {
            root = this.rotateLeft(root);
          }

          break;
        }
      }
    }

    return root;
  }

  public insert(key: number): void {
    if (this.root === null) {
      this.root = new SplayNode(key);
      return;
    }

    this.root = this.splay(this.root, key);

    // Ignore duplicate keys
    if (this.root!.key === key) {
      return;
    }

    const newNode = new SplayNode(key);

    if (key < this.root!.key) {
      newNode.right = this.root;
      newNode.left = this.root!.left;
      this.root!.left = null;
    } else {
      newNode.left = this.root;
      newNode.right = this.root!.right;
      this.root!.right = null;
    }

    this.root = newNode;
  }

  public search(key: number): boolean {
    if (this.root === null) {
      return false;
    }

    this.root = this.splay(this.root, key);

    return this.root!.key === key;
  }

  public delete(key: number): boolean {
    if (this.root === null) {
      return false;
    }

    // Move the requested key (or the closest accessed node) to root
    this.root = this.splay(this.root, key);

    if (this.root!.key !== key) {
      return false;
    }

    const leftSubtree = this.root!.left;
    const rightSubtree = this.root!.right;

    // No left subtree: the right subtree becomes the new tree
    if (leftSubtree === null) {
      this.root = rightSubtree;
      return true;
    }

    // Move the maximum key of the left subtree to its root
    this.root = this.splay(leftSubtree, key);

    // All keys in the right subtree are greater
    this.root!.right = rightSubtree;

    return true;
  }
}
