/**
 * Lightweight in-memory key/value store. Swap the impl for
 * `@react-native-async-storage/async-storage` when persistence is needed —
 * the async signature already matches.
 */
const mem = new Map<string, string>();

export const storageService = {
  async get(key: string): Promise<string | null> {
    return mem.has(key) ? (mem.get(key) as string) : null;
  },
  async set(key: string, value: string): Promise<void> {
    mem.set(key, value);
  },
  async remove(key: string): Promise<void> {
    mem.delete(key);
  },
  async clear(): Promise<void> {
    mem.clear();
  },
};
