/**
 * Test setup: jest-dom matchers and a working in-memory localStorage for jsdom tests.
 */
import "@testing-library/jest-dom/vitest";

/**
 * Newer Node versions ship an experimental global `localStorage` that shadows jsdom's and has no
 * methods unless Node is started with a storage file. Give jsdom tests a working in-memory one.
 */
if (
  typeof window !== "undefined" &&
  typeof (window.localStorage as Partial<Storage> | undefined)?.clear !== "function"
) {
  const store = new Map<string, string>();
  const storage: Storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => void store.set(key, value),
    removeItem: (key) => void store.delete(key),
    clear: () => store.clear(),
    key: (index) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
}
