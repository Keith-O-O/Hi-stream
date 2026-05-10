import { useState, useCallback } from "react";
import type { Content } from "@workspace/api-client-react";

const STORAGE_KEY = "histream_recently_viewed";
const MAX_ITEMS = 12;

function readHistory(): Content[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Content[]) : [];
  } catch {
    return [];
  }
}

function writeHistory(items: Content[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function useRecentlyViewed() {
  const [recentContent, setRecentContent] = useState<Content[]>(() => readHistory());

  const push = useCallback((item: Content) => {
    setRecentContent((prev) => {
      const deduped = [item, ...prev.filter((c) => c.id !== item.id)].slice(0, MAX_ITEMS);
      writeHistory(deduped);
      return deduped;
    });
  }, []);

  const clear = useCallback(() => {
    writeHistory([]);
    setRecentContent([]);
  }, []);

  return { recentContent, push, clear };
}
