"use client";

import { Chevron } from "../BackLink";
import Link from "next/link";
import { useEffect, useState } from "react";
import { flushWorkouts } from "@/lib/pending";
import { signOut } from "@/lib/profile";
import { streak } from "@/lib/streak";
import { supabase, useUser } from "@/lib/supabase";
import SignIn from "../SignIn";

type Row = { id: string; finished_at: string; minutes: number; sets: number; exercises: string[] };

function List() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Send anything waiting first, so a workout finished before signing in shows up.
    void flushWorkouts()
      .then(() =>
        supabase!
          .from("workouts")
          .select("id, finished_at, minutes, sets, exercises")
          .order("finished_at", { ascending: false })
          .limit(365),
      )
      .then(({ data, error }) => (error ? setFailed(true) : setRows(data)));
  }, []);

  if (failed) return <p role="alert" className="text-ready">Couldn&apos;t load your history. Refresh to try again.</p>;
  if (!rows) return <p className="text-mute">Loading…</p>;
  if (!rows.length) return <p className="text-mute">No workouts yet. Finish one and it shows up here.</p>;

  const days = streak(rows.map((r) => r.finished_at));

  return (
    <>
      <p className="font-display text-7xl font-bold text-go">
        {days} <span className="text-2xl text-chalk">day streak</span>
      </p>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl bg-panel p-5">
            <p className="font-semibold">
              {new Date(r.finished_at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <p className="text-mute">{r.exercises[0]?.startsWith("Run") ? `${r.minutes} min` : `${r.sets} sets, ${r.minutes} min`}</p>
            <p className="mt-2 text-sm text-mute">{r.exercises.join(", ")}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function History() {
  const user = useUser();

  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-8">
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
          <Link href="/profile" className="btn btn-secondary w-full">Your profile</Link>
          <List />
          <button onClick={() => void signOut()} className="btn btn-secondary w-full">Sign out</button>
        </>
      ) : (
        <SignIn />
      )}
    </main>
  );
}
