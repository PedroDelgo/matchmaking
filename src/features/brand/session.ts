type SessionStorage = Pick<Storage, "getItem" | "setItem">;

/** A tab session on web; a JavaScript process lifetime if storage is unavailable. */
export function createPresentationSession(
  key: string,
  storage: () => SessionStorage | undefined = () =>
    typeof window === "undefined" ? undefined : window.sessionStorage,
) {
  let claimed = false;
  return {
    claim() {
      if (claimed) return false;
      claimed = true;
      try {
        const session = storage();
        if (session?.getItem(key)) return false;
        session?.setItem(key, "presented");
      } catch {
        // Private/embedded browsers may deny storage. The memory claim survives.
      }
      return true;
    },
  };
}

export const brandIntroSession = createPresentationSession(
  "matchmaking-brand-intro-v1",
);
