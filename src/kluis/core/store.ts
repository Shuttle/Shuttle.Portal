/** Storage that is kept in memory only and is cleared when the browser closes. */
export interface Store {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  remove(...keys: string[]): Promise<void>;
}

export const createMemoryStore = (): Store => {
  const values = new Map<string, unknown>();

  return {
    get: async <T>(key: string) => structuredClone(values.get(key)) as T,
    set: async (key, value) => {
      values.set(key, structuredClone(value));
    },
    remove: async (...keys) => {
      keys.forEach((key) => values.delete(key));
    },
  };
};
