// In-app signal that the current user's saved articles changed, so screens
// that are already mounted (My Articles, the feed's "Saved" markers) reload
// without waiting for a focus event.

const EVENT = "n4d:articles-changed";

export function notifyArticlesChanged() {
  window.dispatchEvent(new Event(EVENT));
}

export function onArticlesChanged(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
