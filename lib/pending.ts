import { supabase } from "./supabase";

export type Finished = { id?: string; finished_at: string; minutes: number; sets: number; exercises: string[] };

const KEY = "pending-workouts";
let memory: Finished[] = []; // used when the browser blocks storage
let running: Promise<boolean> | null = null;

function read(): Finished[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return memory;
  }
}

function write(list: Finished[]) {
  memory = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

/** Kept on the device until it reaches Supabase, so it survives the trip to Google and back. */
export function queueWorkout(workout: Omit<Finished, "id" | "finished_at">) {
  const item = { ...workout, id: crypto.randomUUID?.(), finished_at: new Date().toISOString() };
  write([...read(), item]);
}

async function send() {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;

  for (const item of read()) {
    // Ignoring duplicates makes it safe to send the same workout twice.
    const { error } = await supabase.from("workouts").upsert(item, { onConflict: "id", ignoreDuplicates: true });
    if (error) return false;
    write(read().filter((w) => w.finished_at !== item.finished_at));
  }
  return true;
}

/** Saves anything waiting. True when nothing is left to send. */
export function flushWorkouts() {
  running ??= send().finally(() => (running = null));
  return running;
}
