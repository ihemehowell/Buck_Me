"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AGES, AREAS, LEVELS, saveProfile, useProfile, type Profile } from "@/lib/profile";
import { useUser } from "@/lib/supabase";
import { Chevron } from "../BackLink";

const choice = (on: boolean) =>
  `tile min-h-14 touch-manipulation rounded-2xl border-2 px-2 py-3 text-center font-semibold active:scale-[0.97] ${
    on ? "border-go bg-go text-ink" : "border-line bg-ink"
  }`;
const field = "w-full rounded-2xl border-2 border-line bg-ink px-4 py-3";

const HELP = {
  beginner: "New, or back after a break. Easier moves, longer rest.",
  intermediate: "You train regularly. Standard reps and rest.",
  expert: "Hard training for a while. Harder moves, shorter rest.",
};

// Saves shortly after typing stops, and when the box is left, so nothing needs a Save button.
function Typed({ label, value, onSave, ...input }: { label: string; value: string; onSave: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value">) {
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = useRef(onSave);

  useEffect(() => {
    save.current = onSave;
  });

  function flush() {
    clearTimeout(timer.current);
    if (pending.current !== null) save.current(pending.current);
    pending.current = null;
  }

  // Leaving the page must not lose what was just typed.
  useEffect(() => flush, []);

  return (
    <label className="block">
      <span className="mb-2 block text-sm text-mute">{label}</span>
      <input
        {...input}
        value={draft ?? value}
        onChange={(e) => {
          setDraft(e.target.value);
          pending.current = e.target.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(flush, 700);
        }}
        onBlur={() => {
          flush();
          setDraft(null);
        }}
        className={field}
      />
    </label>
  );
}

const Card = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="space-y-4 rounded-3xl bg-panel p-5">
    <div>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {note && <p className="mt-1 text-sm text-mute">{note}</p>}
    </div>
    {children}
  </section>
);

export default function ProfilePage() {
  const profile = useProfile();
  const user = useUser();
  const [message, setMessage] = useState("");

  async function change(update: Partial<Profile>) {
    const ok = await saveProfile(update);
    setMessage(ok ? "Saved" : "Saved on this device only. We couldn't reach your account.");
  }

  // Empty clears it. Out of range is ignored.
  const number = (key: "height" | "weight", min: number, max: number) => (text: string) => {
    const n = Math.round(Number(text));
    if (!text) void change({ [key]: null });
    else if (n >= min && n <= max) void change({ [key]: n });
  };

  return (
    <main className="mx-auto max-w-md space-y-4 px-5 py-6">
      <Link href="/" className="btn btn-quiet -ml-3">
        <Chevron />
        Back to workouts
      </Link>
      <header className="space-y-2">
        <h1 className="font-display text-5xl font-bold">Your profile</h1>
        <p className="text-mute">Change anything at any time. It saves as you go.</p>
      </header>

      <Card title="About you">
        <Typed label="Name" value={profile.name} maxLength={40} autoComplete="given-name" onSave={(name) => void change({ name })} />
        <div className="grid grid-cols-2 gap-3">
          <Typed label="Height (cm)" value={String(profile.height ?? "")} inputMode="numeric" maxLength={3} onSave={number("height", 100, 250)} />
          <Typed label="Weight (kg)" value={String(profile.weight ?? "")} inputMode="numeric" maxLength={3} onSave={number("weight", 30, 300)} />
        </div>
        <p className="text-sm text-mute">All optional. Height and weight are for your record and don&apos;t change your workouts.</p>
        <fieldset>
          <legend className="mb-2 text-sm text-mute">Age</legend>
          <div className="grid grid-cols-3 gap-2">
            {AGES.map(([id, label]) => (
              <button key={id} aria-pressed={profile.age === id} className={`${choice(profile.age === id)} text-sm`} onClick={() => void change({ age: id })}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card title="Level">
        <div className="space-y-2">
          {LEVELS.map(([id, label]) => (
            <button key={id} aria-pressed={profile.level === id} className={`${choice(profile.level === id)} block w-full !px-4 !text-left`} onClick={() => void change({ level: id })}>
              <span className="block">{label}</span>
              <span className="block text-sm font-normal opacity-75">{HELP[id]}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Your goal">
        <Typed label="What are you training for?" value={profile.goal} maxLength={200} placeholder="e.g. build stronger legs" onSave={(goal) => void change({ goal })} />
        <p className="text-sm text-mute">Your goal is sent to an outside AI service, so leave out personal or health details.</p>
        <fieldset>
          <legend className="mb-2 text-sm text-mute">Workouts per week</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button key={n} aria-pressed={profile.days === n} className={`${choice(profile.days === n)} !px-0`} onClick={() => void change({ days: n })}>
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card title="Go easy on" note="We leave out some exercises that load these areas. This isn't medical advice. If you have pain or an injury, ask a doctor or physiotherapist first.">
        <div className="grid grid-cols-3 gap-2">
          {AREAS.map(([id, label]) => {
            const on = profile.limits.includes(id);
            return (
              <button
                key={id} aria-pressed={on} className={`${choice(on)} text-sm`}
                onClick={() => void change({ limits: on ? profile.limits.filter((x) => x !== id) : [...profile.limits, id] })}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Card>

      <p className="text-sm text-mute">
        {user ? `Saved to ${user.email}.` : <>Saved on this device. <Link href="/login" className="underline">Sign in</Link> to keep it on your account.</>}
      </p>
      <div role="status" className="pointer-events-none sticky bottom-4 flex justify-center">
        {message && <span key={message} className="rise rounded-full bg-chalk px-4 py-2 text-center text-sm font-semibold text-ink">{message}</span>}
      </div>
    </main>
  );
}
