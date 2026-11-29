const KEY_PREFIX = "swati:tracked:";

// Runs `track` at most once per key for this browser tab, so a reloaded thank-you page doesn't count twice.
export function trackOnce(key: string, track: () => void): void {
  const storageKey = `${KEY_PREFIX}${key}`;
  try {
    if (window.sessionStorage.getItem(storageKey)) return;
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // Without storage a reload can count again, which is better than losing the event.
  }
  track();
}
