"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { flushWorkouts } from "@/lib/pending";
import { AGES, LEVELS, signOut, useProfile } from "@/lib/profile";
import { bestStreak, streak, week } from "@/lib/streak";
import { supabase, useUser } from "@/lib/supabase";
import { Chevron } from "../BackLink";
import SignIn from "../SignIn";

type Row = { id: string; finished_at: string; minutes: number; sets: number; exercises: string[] };

const isRun = (r: Row) => !!r.exercises[0]?.startsWith("Run");
const km = (r: Row) => Number(r.exercises[0]?.match(/^Run ([\d.]+) km/)?.[1] ?? 0);

function ProfileCard() {
  const p = useProfile();
  const level = LEVELS.find(([id]) => id === p.level)?.[1];
  const details = [
    ["Level", level],
    ["Age", AGES.find(([id]) => id === p.age)?.[1]],
    ["Height", p.height ? `${p.height} cm` : "Not added"],
    ["Weight", p.weight ? `${p.weight} kg` : "Not added"],
  ];
  return (
    <section className="rounded-3xl bg-panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display min-w-0 truncate text-2xl font-bold">{p.name || "Your profile"}</h2>
        <Link href="/profile" className="btn btn-secondary">Edit</Link>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {details.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-mute">{term}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {p.goal && <p className="mt-4 border-t border-line pt-4"><span className="block text-sm text-mute">Goal</span>{p.goal}</p>}
    </section>
  );
}

function List() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(10);
  const target = useProfile().days;

  useEffect(() => {
    // Send anything waiting first, so a workout finished before signing in shows up.
    void flushWorkouts()
      .then(() =>
        supabase!
          .from("workouts")
          .select("id, finished_at, minutes, sets, exercises")
          .order("finished_at", { ascending: false })
          .limit(1000),
      )
      .then(({ data, error }) => (error ? setFailed(true) : setRows(data)));
  }, []);

  if (failed) return <p role="alert" className="text-ready">Couldn&apos;t load your history. Refresh to try again.</p>;
  if (!rows) return <p className="text-mute">Loading…</p>;
  if (!rows.length)
    return (
      <section className="space-y-4 rounded-3xl bg-panel p-5">
        <p>No workouts yet. Finish one and your streak and totals show up here.</p>
        <Link href="/" className="btn btn-primary w-full">Start a workout</Link>
      </section>
    );

  const dates = rows.map((r) => r.finished_at);
  const days = week(dates);
  const done = days.filter((d) => d.done).length;
  const distance = rows.reduce((sum, r) => sum + km(r), 0);

  // Exercises that come up most often. Runs are counted in the totals instead.
  const counts = new Map<string, number>();
  for (const r of rows) if (!isRun(r)) for (const name of r.exercises) counts.set(name, (counts.get(name) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const stats: [string, string | number][] = [
    ["Day streak", streak(dates)],
    ["Best streak", bestStreak(dates)],
    ["Workouts", rows.length],
    ["Minutes", rows.reduce((sum, r) => sum + r.minutes, 0)],
    ["Sets", rows.reduce((sum, r) => sum + (isRun(r) ? 0 : r.sets), 0)],
    ["Km run", distance.toFixed(1)],
  ];

  return (
    <>
      <section className="rounded-3xl bg-panel p-5">
        <h2 className="font-display text-2xl font-bold">This week</h2>
        <p className="text-mute">
          {done >= target ? `Target reached: ${done} days.` : `${done} of ${target} days.`}
        </p>
        <ol className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {days.map((d, i) => (
            <li key={i}>
              <span
                className={`grid aspect-square place-items-center rounded-full border-2 font-bold ${d.done ? "border-go bg-go text-ink" : d.today ? "border-chalk" : "border-line text-mute"}`}
              >
                {d.done ? "✓" : d.letter}
                <span className="sr-only">{d.done ? " done" : " not done"}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-panel p-3">
            <dt className="text-sm text-mute">{label}</dt>
            <dd className="font-display text-4xl font-bold tabular-nums first-of-type:text-go">{value}</dd>
          </div>
        ))}
      </dl>

      {top.length > 0 && (
        <section className="rounded-3xl bg-panel p-5">
          <h2 className="font-display text-2xl font-bold">You train these most</h2>
          <ul className="mt-3 space-y-2">
            {top.map(([name, n]) => (
              <li key={name} className="flex justify-between gap-3">
                <span>{name}</span>
                <span className="text-mute">{n === 1 ? "once" : `${n} times`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display pt-2 text-2xl font-bold">Past workouts</h2>
        <ul className="space-y-3">
          {rows.slice(0, shown).map((r) => {
            const when = new Date(r.finished_at);
            return (
              <li key={r.id} className="rounded-2xl bg-panel p-5">
                <p className="font-semibold">{when.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
                <p className="text-mute">
                  {isRun(r) ? "Run" : "Workout"} at {when.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}, {r.minutes} min
                  {!isRun(r) && `, ${r.sets} sets`}
                  {km(r) > 0 && `, ${km(r)} km`}
                </p>
                {!isRun(r) && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {r.exercises.map((name) => (
                      <li key={name} className="rounded-full border border-line px-3 py-1 text-sm">{name}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        {rows.length > shown && (
          <button onClick={() => setShown(shown + 10)} className="btn btn-secondary w-full">Show more</button>
        )}
      </section>
    </>
  );
}

export default function History() {
  const user = useUser();

  return (
    <main className="mx-auto max-w-md space-y-4 px-5 py-6">
      <Link href="/" className="btn btn-quiet -ml-3">
        <Chevron />
        Back to workouts
      </Link>
      <h1 className="font-display text-5xl font-bold">Your history</h1>
      {!supabase ? (
        <p className="text-mute">History isn&apos;t set up yet. Add your Supabase keys to .env.local and restart.</p>
      ) : user === undefined ? (
        <p className="text-mute">Loading…</p>
      ) : user ? (
        <>
          <ProfileCard />
          <List />
          <button onClick={() => void signOut()} className="btn btn-quiet w-full">Sign out</button>
        </>
      ) : (
        <SignIn />
      )}
    </main>
  );
}
