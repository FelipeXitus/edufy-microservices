export class EmailAddress {
  private readonly value: string;

  constructor(address: string) {
    if (!address || !address.includes('@')) {
      throw new Error(`Invalid email address: ${address}`);
    }
    this.value = address.trim();
  }

  toString(): string {
    return this.value;
  }
}
