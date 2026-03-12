/**
 * Mock for react-native-mmkv backed by an in-memory Map.
 * Matches the real MMKV API: getString, set, delete.
 */
export class MMKV {
  private store: Map<string, string>;

  constructor(_config?: { id?: string }) {
    this.store = new Map();
  }

  set(key: string, value: string | boolean | number): void {
    this.store.set(key, String(value));
  }

  getString(key: string): string | undefined {
    return this.store.get(key);
  }

  getBoolean(key: string): boolean | undefined {
    const val = this.store.get(key);
    if (val === undefined) return undefined;
    return val === 'true';
  }

  getNumber(key: string): number | undefined {
    const val = this.store.get(key);
    if (val === undefined) return undefined;
    return Number(val);
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  contains(key: string): boolean {
    return this.store.has(key);
  }

  clearAll(): void {
    this.store.clear();
  }

  getAllKeys(): string[] {
    return Array.from(this.store.keys());
  }
}
