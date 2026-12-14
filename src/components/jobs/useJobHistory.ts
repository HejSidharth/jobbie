import { useCallback, useEffect, useRef, useState } from "react";

export function useStoredList(key: string) {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Keep the current session usable when browser storage is unavailable.
    }
  }, [key, items]);
  return [items, setItems] as const;
}

export function useJobHistory() {
  const [history, setHistory] = useStoredList("jobbie-viewed-jobs");
  // Freeze exclusions for the visit so reading a row never shifts the list.
  const [hidden, setHidden] = useState(() => new Set(history));
  const list = useRef<HTMLDivElement>(null);
  const markAsViewed = useCallback((id: string) => {
    setHistory(prev => prev.includes(id) ? prev : [...prev, id]);
    setHidden(prev => new Set(prev).add(id));
  }, [setHistory]);

  const observe = useCallback(() => {
    if (!list.current || !window.IntersectionObserver) return;
    const timers = new Map<Element, number>();
    const visible = new Set<Element>();
    function schedule(row: Element) {
      window.clearTimeout(timers.get(row));
      if (document.hidden || !visible.has(row)) return;
      timers.set(row, window.setTimeout(() => {
        const id = row.getAttribute("data-job-id");
        if (id && !document.hidden) {
          setHistory(prev => prev.includes(id) ? prev : [...prev, id]);
          observer.unobserve(row);
          visible.delete(row);
        }
      }, 1000));
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.6) visible.add(entry.target);
        else visible.delete(entry.target);
        schedule(entry.target);
      }
    }, { threshold: 0.6, rootMargin: "-56px 0px 0px" });
    list.current.querySelectorAll("[data-job-id]").forEach(row => observer.observe(row));
    const onVisibilityChange = () => visible.forEach(schedule);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      observer.disconnect();
      timers.forEach(timer => window.clearTimeout(timer));
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [setHistory]);

  function resetHistory() {
    if (!window.confirm("Clear seen history for all companies and categories? Saved and applied jobs will be kept.")) return;
    setHidden(new Set());
    setHistory([]);
  }
  return { list, observe, hidden, history, markAsViewed, resetHistory };
}
