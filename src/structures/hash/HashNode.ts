export class HashNode {
  public key: number;
  public next: HashNode | null;

  constructor(key: number) {
    this.key = key;
    this.next = null;
  }
}
