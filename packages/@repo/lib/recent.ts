import { useState } from "react";

/**
 * Creates a list of recent choices kept in the browser's local storage rather than the dataset, one list per scope.
 *
 * @param storageKey - Local storage key the lists are kept under, followed by each list's scope.
 * @param limit - Number of choices each list keeps.
 * @returns Functions that read, add to, and clear a list.
 */
export function createRecentStore(storageKey: string, limit: number) {
  /**
   * Builds the storage key for one list.
   *
   * @param scope - The list's scope.
   * @returns The storage key.
   */
  function getStorageKey(scope: string) {
    return `${storageKey}:${scope}`;
  }

  /**
   * Reads a list.
   *
   * @param scope - The list's scope.
   * @returns The choices, most recent first.
   */
  function read(scope: string) {
    try {
      const stored: unknown = JSON.parse(globalThis.localStorage.getItem(getStorageKey(scope)) ?? "[]");
      if (!Array.isArray(stored)) return [];

      return stored.filter((entry: unknown) => typeof entry === "string");
    } catch {
      return [];
    }
  }

  /**
   * Adds a choice to the front of a list.
   *
   * @param scope - The list's scope.
   * @param name - The choice.
   * @returns The updated choices, most recent first.
   */
  function write(scope: string, name: string) {
    const updated = [name, ...read(scope).filter((entry) => entry !== name)].slice(0, limit);

    try {
      globalThis.localStorage.setItem(getStorageKey(scope), JSON.stringify(updated));
    } catch {
      // If storage is blocked, the choice just isn't remembered.
    }

    return updated;
  }

  /**
   * Clears a list.
   *
   * @param scope - The list's scope.
   */
  function clear(scope: string) {
    try {
      globalThis.localStorage.removeItem(getStorageKey(scope));
    } catch {
      // If storage is blocked, there's nothing to clear.
    }
  }

  return { read, write, clear };
}

/**
 * Tracks one list of recent choices. The list is read when the component mounts, so choices made in another tab are
 * included.
 *
 * @param store - The store the list is kept in.
 * @param scope - The list's scope.
 * @returns The recent choices, most recent first, and functions to add to and clear them.
 */
export function useRecent(store: ReturnType<typeof createRecentStore>, scope: string) {
  const [recent, setRecent] = useState<string[]>(() => store.read(scope));

  function remember(name: string) {
    setRecent(store.write(scope, name));
  }

  function forget() {
    store.clear(scope);
    setRecent([]);
  }

  return { recent, remember, forget };
}
