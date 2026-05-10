import { useState, useCallback } from "react";

const STORAGE_KEY = "histream_search_history";
const MAX_ITEMS = 8;

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeHistory(items: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
  }
}

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>(() => readHistory());

  const push = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setHistory((prev) => {
      const deduped = [trimmed, ...prev.filter((h) => h.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_ITEMS);
      writeHistory(deduped);
      return deduped;
    });
  }, []);

  const remove = useCallback((term: string) => {
    setHistory((prev) => {
      const next = prev.filter((h) => h !== term);
      writeHistory(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    writeHistory([]);
    setHistory([]);
  }, []);

  return { history, push, remove, clear };
}
