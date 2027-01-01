import { useSyncExternalStore } from "react";
import type { Workout } from "@/app/Session";

/** Today's built workout and how far into it the person is, kept on this device. */
export type Saved = { day: string; fits: string; workout: Workout; step: number; spent: number };
export type Slot = "strength" | "calisthenics";

const cache = new Map<Slot, Saved | null>();
const listeners = new Set<() => void>();

function read(slot: Slot) {
  if (!cache.has(slot)) {
    try {
      cache.set(slot, JSON.parse(localStorage.getItem(`today-${slot}`) ?? "null"));
    } catch {
      cache.set(slot, null);
    }
  }
  const saved = cache.get(slot);
  // Yesterday's workout is finished business.
  return saved?.day === new Date().toDateString() ? saved : null;
}

export function keep(slot: Slot, saved: Saved | null) {
  cache.set(slot, saved);
  try {
    if (saved) localStorage.setItem(`today-${slot}`, JSON.stringify(saved));
    else localStorage.removeItem(`today-${slot}`);
  } catch {}
  listeners.forEach((l) => l());
}

export function useSaved(slot: Slot) {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => read(slot),
    () => null,
  );
}
