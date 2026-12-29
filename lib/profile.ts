import { useEffect, useSyncExternalStore } from "react";
import { supabase, useUser } from "./supabase";

export const LEVELS = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["expert", "Expert"]] as const;
export const AGES = [["under_40", "Under 40"], ["40_59", "40 to 59"], ["60_plus", "60 or older"]] as const;
export const AREAS = [["knees", "Knees"], ["shoulders", "Shoulders"], ["lower_back", "Lower back"]] as const;

export type Profile = {
  level: (typeof LEVELS)[number][0];
  age: (typeof AGES)[number][0];
  limits: string[];
  goal: string;
};

// owner and dirty stop one person's details being copied into another's account.
type Stored = Profile & { owner?: string; dirty?: boolean };

const KEY = "profile";
const DEFAULT: Stored = { level: "beginner", age: "under_40", limits: [], goal: "" };
let cache: Stored | null = null;
const listeners = new Set<() => void>();

function read(): Stored {
  if (!cache) {
    try {
      cache = { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    } catch {
      cache = DEFAULT;
    }
  }
  return cache!;
}

function write(next: Stored) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function currentUser() {
  const { data } = (await supabase?.auth.getSession()) ?? { data: null };
  return data?.session?.user.id;
}

async function push(id: string) {
  const { level, age, limits, goal } = read();
  const { error } = await supabase!.from("profiles").upsert({ user_id: id, level, age, limits, goal });
  if (!error) write({ ...read(), owner: id, dirty: false });
  return !error;
}

/** Saves on the device, and to the account when signed in. False if the account save failed. */
export async function saveProfile(change: Partial<Profile>) {
  write({ ...read(), ...change, dirty: true });
  const id = await currentUser();
  return id ? push(id) : true;
}

async function sync(id: string) {
  if (read().owner && read().owner !== id) write(DEFAULT);
  if (read().dirty && read().owner === id) return void (await push(id));

  const { data, error } = await supabase!.from("profiles").select("level, age, limits, goal").maybeSingle();
  if (error) return;
  if (data) write({ ...(data as Profile), owner: id, dirty: false });
  else await push(id);
}

export async function signOut() {
  await supabase?.auth.signOut();
  write(DEFAULT);
}

export function useProfile(): Profile {
  const profile = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const user = useUser();

  useEffect(() => {
    if (user) void sync(user.id);
  }, [user]);

  return profile;
}
