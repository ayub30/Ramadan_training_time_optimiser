/**
 * Mock for react-native-mmkv backed by an in-memory Map.
 * Exports createMMKV factory (new API) and legacy MMKV class.
 * Matches the real MMKV API: getString, set, delete, clearAll.
 */

class MMKVInstance {
  private store: Map<string, string>;

  constructor(_config?: { id?: string; encryptionKey?: string }) {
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

  remove(key: string): boolean {
    const had = this.store.has(key);
    this.store.delete(key);
    return had;
  }

  /** @deprecated use remove() */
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

// New factory API (react-native-mmkv v3+)
export function createMMKV(_config?: { id?: string }): MMKVInstance {
  return new MMKVInstance(_config);
}

// Legacy class export for backwards compatibility
export { MMKVInstance as MMKV };
