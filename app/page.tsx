"use client";

import Image from "next/image";
import { useState } from "react";
import AccountLink from "./AccountLink";
import ModeNav from "./ModeNav";
import Link from "next/link";
import { LEVELS, saveProfile, useProfile } from "@/lib/profile";
import Plan from "./Plan";
import Session, { type Workout } from "./Session";

const GEAR = [
  ["dumbbells", "Dumbbells"],
  ["barbell", "Barbell"],
  ["bench", "Bench"],
  ["pullup_bar", "Pull-up bar"],
  ["kettlebell", "Kettlebell"],
  ["bands", "Resistance bands"],
];
const FOCUS = [["full", "Full body"], ["upper", "Upper"], ["lower", "Lower"], ["core", "Core"]];
const TIMES = [10, 20, 30, 45, 60];
const STEPS = 3; // phones show one step at a time

const tile = (on: boolean) =>
  `tile min-h-14 touch-manipulation select-none rounded-2xl border-2 px-4 py-4 text-left font-semibold transition active:scale-[0.97] ${
    on ? "border-go bg-go text-ink hover:brightness-105" : "border-line bg-panel hover:border-mute"
  }`;

const primary = "btn btn-primary btn-lg w-full";

export default function Home() {
  const [equipment, setEquipment] = useState<string[]>([]);
  const [focus, setFocus] = useState("full");
  const [minutes, setMinutes] = useState(30);
  const [typedGoal, setGoal] = useState<string | null>(null);
  const profile = useProfile();
  const goal = typedGoal ?? profile.goal;
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);

  const onStep = (n: number) => (step === n ? "" : "max-md:hidden");
  function go(n: number) {
    setStep(n);
    window.scrollTo(0, 0);
  }

  async function build() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ equipment, focus, minutes, goal, level: profile.level, age: profile.age, limits: profile.limits }),
      });
      if (res.status === 429) return setError("Too many workouts in a short time. Wait a minute, then try again.");
      if (res.status === 422) return setError("No exercises fit these choices. Try another focus, or change your profile.");
      if (!res.ok) throw new Error();
      setWorkout(await res.json());
      window.scrollTo(0, 0);
    } catch {
      setError("Couldn't build a workout. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const exit = () => {
    setStarted(false);
    setWorkout(null);
  };

  if (workout && started) return <Session workout={workout} onExit={exit} />;
  if (workout) return <Plan workout={workout} onBack={exit} onBegin={() => setStarted(true)} />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5">
      <nav className="flex items-center justify-between py-4">
        <Image src="/logo.svg" alt="BUCKMe" width={135} height={40} priority className="h-9 w-auto" />
        <AccountLink />
      </nav>
      <div className="md:max-w-md">
        <ModeNav current="/" />
      </div>

      <main className="grid flex-1 grid-cols-1 content-start gap-8 py-4 md:grid-cols-[1fr_1.2fr] md:gap-16 md:py-12">
        <header className={`md:sticky md:top-12 md:self-start ${onStep(0)}`}>
          <h1 className="font-display text-4xl font-bold leading-[0.9] md:text-8xl">Train anywhere.</h1>
          <p className="mt-4 hidden max-w-sm text-lg text-mute md:block">
            A gym, a bedroom or a hotel floor. Choose what you have and get a workout that fits.
          </p>
        </header>

        <div className="min-w-0 space-y-9 md:col-start-2">
          <div className="md:hidden">
            <p className="mb-2 text-sm text-mute">Step {step + 1} of {STEPS}</p>
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: STEPS }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-go" : "bg-line"}`} />
              ))}
            </div>
          </div>

        <fieldset className={`step-in min-w-0 ${onStep(0)}`}>
          <legend className="font-display mb-3 text-2xl font-bold">Equipment</legend>
          <div className="grid grid-cols-2 gap-3">
            <button
              aria-pressed={!equipment.length}
              className={`${tile(!equipment.length)} tile-check col-span-2`}
              onClick={() => setEquipment([])}
            >
              No equipment, just my body
            </button>
            {GEAR.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={equipment.includes(id)}
                className={`${tile(equipment.includes(id))} tile-check`}
                onClick={() =>
                  setEquipment((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
                }
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={`step-in min-w-0 ${onStep(1)}`}>
          <legend className="font-display mb-3 text-2xl font-bold">Level</legend>
          <div className="grid grid-cols-3 gap-2">
            {LEVELS.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={profile.level === id}
                className={`${tile(profile.level === id)} !px-1 !text-center text-sm sm:text-base`}
                onClick={() => void saveProfile({ level: id })}
              >
                {label}
              </button>
            ))}
          </div>
          <Link href="/profile" className="btn btn-quiet -ml-3 mt-2">Add your details</Link>
        </fieldset>

        <fieldset className={`step-in min-w-0 ${onStep(1)}`}>
          <legend className="font-display mb-3 text-2xl font-bold">Focus</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FOCUS.map(([id, label]) => (
              <button key={id} aria-pressed={focus === id} className={`${tile(focus === id)} !px-2 !text-center`} onClick={() => setFocus(id)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={`step-in min-w-0 ${onStep(2)}`}>
          <legend className="font-display mb-3 text-2xl font-bold">Minutes</legend>
          <div className="grid grid-cols-5 gap-2">
            {TIMES.map((t) => (
              <button
                key={t}
                aria-pressed={minutes === t}
                className={`${tile(minutes === t)} font-display !px-0 !text-center text-2xl`}
                onClick={() => setMinutes(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>

        <label className={`step-in block ${onStep(2)}`}>
          <span className="font-display mb-3 block text-2xl font-bold">Goal (optional)</span>
          <input
            value={goal}
            maxLength={200}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. build stronger legs"
            aria-describedby="goal-note"
            className="w-full rounded-2xl border-2 border-line bg-panel px-4 py-4"
          />
          <span id="goal-note" className="mt-2 block text-sm text-mute">
            Your goal is sent to an outside AI service, so leave out personal or health details.
          </span>
        </label>

          {error && <p role="alert" className="text-ready">{error}</p>}

          <div className="hidden md:block">
            <button onClick={build} disabled={loading} className={primary}>
              {loading && <span className="spinner" aria-hidden />}
              {loading ? "Building your workout…" : "Build my workout"}
            </button>
          </div>
        </div>
      </main>

      <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-line bg-ink px-5 py-4 md:hidden">
        {step > 0 && (
          <button onClick={() => go(step - 1)} className="btn btn-secondary mb-1 px-6">
            Back
          </button>
        )}
        <button
          onClick={() => (step < STEPS - 1 ? go(step + 1) : build())}
          disabled={loading}
          className={primary}
        >
          {loading && <span className="spinner" aria-hidden />}
          {step < STEPS - 1 ? "Next" : loading ? "Building…" : "Build my workout"}
        </button>
      </div>
    </div>
  );
}
