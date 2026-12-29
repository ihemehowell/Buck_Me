"use client";

import Link from "next/link";
import { useState } from "react";
import { AGES, AREAS, LEVELS, saveProfile, useProfile, type Profile } from "@/lib/profile";
import { useUser } from "@/lib/supabase";
import { Chevron } from "../BackLink";

const choice = (on: boolean) => `btn ${on ? "btn-primary" : "btn-secondary mb-1"} w-full`;

const HELP = {
  beginner: "New to training or coming back after a break. Easier moves, fewer reps, longer rest.",
  intermediate: "You train regularly. Standard reps and rest.",
  expert: "You have trained hard for a while. Harder moves, more reps and sets, shorter rest.",
};

export default function ProfilePage() {
  const profile = useProfile();
  const user = useUser();
  const [message, setMessage] = useState("");

  async function change(update: Partial<Profile>) {
    setMessage("");
    const ok = await saveProfile(update);
    setMessage(ok ? "Saved." : "Saved on this device only. We couldn't reach your account.");
  }

  return (
    <main className="mx-auto max-w-md space-y-8 px-5 py-8">
      <Link href="/" className="btn btn-quiet -ml-3">
        <Chevron />
        Back to workouts
      </Link>
      <header className="space-y-2">
        <h1 className="font-display text-5xl font-bold">Your profile</h1>
        <p className="text-mute">Your workouts are fitted to these answers.</p>
      </header>

      <fieldset className="space-y-3">
        <legend className="font-display mb-3 text-2xl font-bold">Level</legend>
        {LEVELS.map(([id, label]) => (
          <button key={id} aria-pressed={profile.level === id} className={choice(profile.level === id)} onClick={() => void change({ level: id })}>
            {label}
          </button>
        ))}
        <p className="text-mute">{HELP[profile.level]}</p>
      </fieldset>

      <fieldset>
        <legend className="font-display mb-3 text-2xl font-bold">Age</legend>
        <div className="grid grid-cols-3 gap-2">
          {AGES.map(([id, label]) => (
            <button key={id} aria-pressed={profile.age === id} className={`${choice(profile.age === id)} !px-1 text-sm`} onClick={() => void change({ age: id })}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-display mb-1 text-2xl font-bold">Go easy on (optional)</legend>
        <p className="mb-3 text-sm text-mute">
          We leave out some exercises that load these areas. This isn&apos;t medical advice. If you have pain or an injury, ask a doctor or physiotherapist first.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {AREAS.map(([id, label]) => {
            const on = profile.limits.includes(id);
            return (
              <button
                key={id} aria-pressed={on} className={`${choice(on)} !px-1 text-sm`}
                onClick={() => void change({ limits: on ? profile.limits.filter((x) => x !== id) : [...profile.limits, id] })}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="block">
        <span className="font-display mb-3 block text-2xl font-bold">Your main goal</span>
        <input
          key={profile.goal}
          defaultValue={profile.goal} maxLength={200} placeholder="e.g. build stronger legs"
          onBlur={(e) => e.target.value !== profile.goal && void change({ goal: e.target.value })}
          className="w-full rounded-2xl border-2 border-line bg-panel px-4 py-4"
        />
      </label>

      <p role="status" className="min-h-6 text-go">{message}</p>
      <p className="text-sm text-mute">
        {user ? "Saved to your account." : <>Saved on this device. <Link href="/login" className="underline">Sign in</Link> to keep it on your account.</>}
      </p>
    </main>
  );
}