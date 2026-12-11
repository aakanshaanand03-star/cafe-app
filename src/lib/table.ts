"use client";

import { useSyncExternalStore } from "react";

/** Set when a customer scans a table's QR code; orders from this phone then go to that table. */
const KEY = "cafe-table-v1";
/** A scan is good for one visit: after this long the phone stops ordering for that table. */
const TTL_MS = 4 * 60 * 60 * 1000;

type Saved = { table: number; at: number };

const listeners = new Set<() => void>();
let cache: { table: number | null; checkedAt: number } | null = null;

function read(): number | null {
  // Re-read at most once a minute so an expired scan drops off without a reload.
  if (cache && Date.now() - cache.checkedAt < 60_000) return cache.table;
  let table: number | null = null;
  try {
    const saved: Saved | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && Date.now() - saved.at < TTL_MS) table = saved.table;
  } catch {
    // Ignore unreadable storage.
  }
  cache = { table, checkedAt: Date.now() };
  return table;
}

function write(table: number | null) {
  if (table == null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify({ table, at: Date.now() } satisfies Saved));
  cache = null;
  listeners.forEach((l) => l());
}

export const setTable = (table: number) => write(table);
export const leaveTable = () => write(null);

/** The table this phone is ordering for, or null when browsing from home. */
export function useTable() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => null,
  );
}
