import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "travelance_wishlist_ids";
const EVENT_NAME = "travelance-wishlist-updated";

function readIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useWishlist() {
  const [ids, setIds] = useState(readIds);

  useEffect(() => {
    const sync = () => setIds(readIds());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggleWishlist = useCallback((listingId) => {
    if (!listingId) return false;
    const current = readIds();
    const exists = current.includes(listingId);
    const next = exists ? current.filter((x) => x !== listingId) : [...current, listingId];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setIds(next);
    window.dispatchEvent(new Event(EVENT_NAME));
    return !exists;
  }, []);

  const isSaved = useCallback((listingId) => ids.includes(listingId), [ids]);

  return { wishlistIds: ids, isSaved, toggleWishlist };
}
