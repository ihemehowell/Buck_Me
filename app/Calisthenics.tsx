"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LADDERS, choose, stepFor, useChoices } from "@/lib/calisthenics";
import { useProfile } from "@/lib/profile";
import AccountLink from "./AccountLink";
import ModeNav from "./ModeNav";
import Plan from "./Plan";
import Session, { type Workout } from "./Session";

const REST = { beginner: 75, intermediate: 60, expert: 45 };
const EXTRA_REST = { under_40: 0, "40_59": 15, "60_plus": 30 };
const GEAR = [["bar", "I have a pull-up bar"], ["dipbars", "I have dip bars"]] as const;

export default function Calisthenics() {
  const profile = useProfile();
  const choices = useChoices();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [started, setStarted] = useState(false);

  const usable = LADDERS.filter((l) => (!l.needs || choices[l.needs]) && !profile.limits.includes(l.skipFor));
  const exit = () => {
    setStarted(false);
    setWorkout(null);
  };

  function build() {
    setWorkout({
      sets: 3,
      rest: REST[profile.level] + EXTRA_REST[profile.age],
      source: "plan",
      tip: "When all 3 sets feel comfortable, move up a step next time.",
      exercises: usable.map((l) => ({ area: l.id, ...l.moves[stepFor(l, choices, profile.level)] })),
    });
    window.scrollTo(0, 0);
  }

  if (workout && started) return <Session workout={workout} onExit={exit} />;
  if (workout) return <Plan workout={workout} onBack={exit} onBegin={() => setStarted(true)} />;

  return (
    <main className="mx-auto max-w-2xl px-5">
      <div className="flex items-center justify-between py-4">
        <Image src="/logo.svg" alt="BUCKMe" width={135} height={40} priority className="h-9 w-auto" />
        <AccountLink />
      </div>
      <ModeNav current="/calisthenics" />

      <h1 className="font-display mt-8 text-4xl font-bold leading-none md:text-6xl">Master your body.</h1>
      <p className="mt-3 text-mute">Choose the move you can do with good form in each row. Move up as you get stronger.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {GEAR.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={!!choices[id]}
            onClick={() => choose({ [id]: !choices[id] })}
            className={`tile tile-check min-h-14 rounded-2xl border-2 px-4 py-3 text-left font-semibold ${choices[id] ? "border-go bg-go text-ink" : "border-line bg-panel"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="mt-6 space-y-3">
        {usable.map((l) => {
          const at = stepFor(l, choices, profile.level);
          return (
            <li key={l.id} className="rounded-2xl bg-panel p-5">
              <p className="text-sm text-mute">{l.title}: step {at + 1} of {l.moves.length}</p>
              <p key={at} className="rise font-display text-2xl font-bold">{l.moves[at].name}</p>
              <div className="my-3 flex gap-1" aria-hidden>
                {l.moves.map((m, i) => (
                  <span key={m.name} className={`h-1.5 flex-1 rounded-full ${i <= at ? "bg-go" : "bg-line"}`} />
                ))}
              </div>
              <div className="flex gap-3">
                <button className="btn btn-secondary flex-1" disabled={at === 0} onClick={() => choose({ [l.id]: at - 1 })}>
                  Easier
                </button>
                <button className="btn btn-secondary flex-1" disabled={at === l.moves.length - 1} onClick={() => choose({ [l.id]: at + 1 })}>
                  Harder
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {profile.limits.length > 0 && (
        <p className="mt-4 text-sm text-mute">
          Some rows are hidden because your <Link href="/profile" className="underline">profile</Link> says to go easy on an area.
        </p>
      )}

      <div className="sticky bottom-0 bg-ink py-5">
        <button onClick={build} disabled={!usable.length} className="btn btn-primary btn-lg w-full">
          Build my workout
        </button>
      </div>
    </main>
  );
}
