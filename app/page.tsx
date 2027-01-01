"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { flushWorkouts } from "@/lib/pending";
import { LEVELS, useProfile } from "@/lib/profile";
import { streak, week } from "@/lib/streak";
import { supabase, useUser } from "@/lib/supabase";
import TabBar from "./TabBar";

type Row = { id: string; finished_at: string; minutes: number; exercises: string[] };

const WAYS = [
  { href: "/strength", title: "Strength", detail: "With your equipment or none", color: "var(--color-go)", icon: "M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6" },
  { href: "/calisthenics", title: "Calisthenics", detail: "Skill ladders, body weight", color: "var(--color-ready)", icon: "M3 4h18M8 4v5M16 4v5M12 13a2 2 0 100-4 2 2 0 000 4zM12 13v4l-3 4M12 17l3 4" },
  { href: "/run", title: "Running", detail: "Intervals or a free run", color: "var(--color-rest)", icon: "M14 6a2 2 0 100-4 2 2 0 000 4zM7 11l4-3 3 2 2 4h4M11 8l-1 7 4 3v4M10 15l-4 5" },
];

const never = () => () => {};

function startOfWeek() {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

/** One arc for each training day wanted this week. */
function Ring({ done, target }: { done: number; target: number }) {
  const point = (degrees: number) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return `${(50 + 43 * Math.cos(a)).toFixed(2)} ${(50 + 43 * Math.sin(a)).toFixed(2)}`;
  };
  const gap = 14;
  const size = 360 / target - gap;
  return (
    <div className="relative grid h-44 w-44 shrink-0 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
        {Array.from({ length: target }, (_, i) => {
          const from = i * (360 / target) + gap / 2;
          return (
            <path
              key={i} fill="none" strokeWidth="10" className={i < done ? "stroke-go" : "stroke-line"}
              d={`M${point(from)}A43 43 0 ${size > 180 ? 1 : 0} 1 ${point(from + size)}`}
            />
          );
        })}
      </svg>
      <p className="text-center">
        <span className="font-display block text-5xl font-bold leading-none">{done}/{target}</span>
        <span className="text-sm text-mute">days</span>
      </p>
    </div>
  );
}

export default function Home() {
  const user = useUser();
  const profile = useProfile();
  // The clock is only read in the browser, never while the page is built.
  const hour = useSyncExternalStore(never, () => new Date().getHours(), () => -1);
  const [rows, setRows] = useState<Row[]>([]);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    void flushWorkouts()
      .then(() => supabase!.from("workouts").select("id, finished_at, minutes, exercises").order("finished_at", { ascending: false }).limit(365))
      .then(({ data }) => data && setRows(data));
  }, [userId]);

  const mine = userId ? rows : [];
  const dates = mine.map((r) => r.finished_at);
  const days = hour < 0 ? [] : week(dates);
  const done = days.filter((d) => d.done).length;

  const thisWeek = hour < 0 ? [] : mine.filter((r) => new Date(r.finished_at) >= startOfWeek());
  const km = thisWeek.reduce((sum, r) => sum + Number(r.exercises[0]?.match(/^Run ([\d.]+) km/)?.[1] ?? 0), 0);
  const stats = [
    ["Day streak", hour < 0 ? 0 : streak(dates)],
    ["Minutes this week", thisWeek.reduce((sum, r) => sum + r.minutes, 0)],
    ["Km this week", km.toFixed(1)],
  ];

  const greeting = hour < 0 ? "Welcome" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = profile.name || "athlete";
  const last = mine[0];

  return (
    <main className="mx-auto max-w-md space-y-5 px-5 pb-32 pt-4">
      <header className="flex items-center justify-between gap-3">
        <Image src="/logo.svg" alt="BUCKMe" width={135} height={40} priority className="h-9 w-auto" />
        <Link href={user ? "/profile" : "/login"} className={`btn ${user ? "btn-secondary h-12 w-12 rounded-full !p-0" : "btn-secondary rounded-full"}`} aria-label={user ? "Your profile" : undefined}>
          {user ? name[0].toUpperCase() : "Sign in"}
        </Link>
      </header>

      <div>
        <p className="text-mute">{greeting},</p>
        <h1 className="font-display break-words text-5xl font-bold leading-none">{name}</h1>
      </div>

      <section className="rise rounded-3xl bg-panel p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold">This week</h2>
          <span className="rounded-full border border-line px-3 py-1 text-sm text-mute">{LEVELS.find(([id]) => id === profile.level)?.[1]}</span>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <Ring done={Math.min(done, profile.days)} target={profile.days} />
          <dl className="min-w-0 flex-1 space-y-3">
            {stats.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-xs text-mute">{label}</dt>
                <dd className="font-display text-3xl font-bold leading-none tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 border-t border-line pt-4 text-sm text-mute">
          {!userId
            ? "Sign in to track your week."
            : done >= profile.days
              ? "Weekly target reached."
              : `${profile.days - done} more ${profile.days - done === 1 ? "day" : "days"} to reach your target.`}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold">Train today</h2>
        {WAYS.map((w) => (
          <Link key={w.href} href={w.href} className="flex items-center gap-4 rounded-2xl bg-panel p-4 transition active:scale-[0.98]">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-ink" style={{ background: w.color }}>
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={w.icon} />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{w.title}</span>
              <span className="block text-sm text-mute">{w.detail}</span>
            </span>
            <span aria-hidden className="text-2xl text-mute">›</span>
          </Link>
        ))}
      </section>

      {last && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Last workout</h2>
            <Link href="/history" className="btn btn-quiet -mr-3">See all</Link>
          </div>
          <div className="rounded-2xl bg-panel p-4">
            <p className="font-semibold">{new Date(last.finished_at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}, {last.minutes} min</p>
            <p className="text-sm text-mute">{last.exercises.join(", ")}</p>
          </div>
        </section>
      )}
      <TabBar current="/" />
    </main>
  );
}
