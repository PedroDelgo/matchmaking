type Session = Pick<Storage, "getItem" | "setItem">;

export function createPresentationHistory(
  storage: () => Session | undefined = () =>
    typeof window === "undefined" ? undefined : window.sessionStorage,
) {
  const memory = new Map<string, string[]>();
  const storageKey = (scope: string) =>
    `matchmaking-champions-v1:${encodeURIComponent(scope)}`;
  return {
    read(scope: string): string[] {
      if (!memory.has(scope)) {
        let keys: string[] = [];
        try {
          const stored: unknown = JSON.parse(
            storage()?.getItem(storageKey(scope)) ?? "[]",
          );
          if (Array.isArray(stored))
            keys = stored
              .filter(
                (key): key is string =>
                  typeof key === "string" && key.length < 1024,
              )
              .slice(-32);
        } catch {
          /* Memory remains available when session storage is denied. */
        }
        memory.set(scope, keys);
      }
      return [...memory.get(scope)!];
    },
    remember(scope: string, key: string) {
      const keys = this.read(scope);
      if (keys.includes(key)) return false;
      const next = [...keys.slice(-31), key];
      memory.set(scope, next);
      try {
        storage()?.setItem(storageKey(scope), JSON.stringify(next));
      } catch {
        /* memory fallback */
      }
      return true;
    },
    clear() {
      for (const scope of memory.keys()) {
        try {
          storage()?.setItem(storageKey(scope), "[]");
        } catch {
          /* memory fallback */
        }
      }
      memory.clear();
    },
  };
}
export const championPresentationHistory = createPresentationHistory();
