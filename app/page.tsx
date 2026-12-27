"use client";

import { useState } from "react";
import AccountLink from "./AccountLink";
import Plan from "./Plan";
import Session, { type Workout } from "../api/Session";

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

const tile = (on: boolean) =>
  `rounded-2xl border-2 px-4 py-4 text-left font-semibold transition-colors ${
    on ? "border-go bg-go text-ink" : "border-line bg-panel hover:border-mute"
  }`;

export default function Home() {
  const [equipment, setEquipment] = useState<string[]>([]);
  const [focus, setFocus] = useState("full");
  const [minutes, setMinutes] = useState(30);
  const [goal, setGoal] = useState("");
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function build() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ equipment, focus, minutes, goal }),
      });
      if (!res.ok) throw new Error();
      setWorkout(await res.json());
      window.scrollTo(0, 0);
    } catch {
      setError("Couldn't build a workout. Check that the Python API is running, then try again.");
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
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-5 py-10 md:grid-cols-[1fr_1.2fr] md:gap-16 md:py-20">
      <header className="md:sticky md:top-20 md:self-start">
        <h1 className="font-display text-6xl font-bold leading-[0.9] md:text-8xl">Train anywhere.</h1>
        <p className="mt-5 max-w-sm text-lg text-mute">
          A gym, a bedroom or a hotel floor. Choose what you have and get a workout that fits.
        </p>
        <AccountLink />
      </header>

      <div className="min-w-0 space-y-9">
        <fieldset className="min-w-0">
          <legend className="font-display mb-3 text-2xl font-bold">Equipment</legend>
          <div className="grid grid-cols-2 gap-3">
            <button
              aria-pressed={!equipment.length}
              className={`${tile(!equipment.length)} col-span-2`}
              onClick={() => setEquipment([])}
            >
              No equipment, just my body
            </button>
            {GEAR.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={equipment.includes(id)}
                className={tile(equipment.includes(id))}
                onClick={() =>
                  setEquipment((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
                }
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="font-display mb-3 text-2xl font-bold">Focus</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FOCUS.map(([id, label]) => (
              <button key={id} aria-pressed={focus === id} className={`${tile(focus === id)} !px-2 !text-center`} onClick={() => setFocus(id)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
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

        <label className="block">
          <span className="font-display mb-3 block text-2xl font-bold">Goal (optional)</span>
          <input
            value={goal}
            maxLength={200}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. build stronger legs"
            className="w-full rounded-2xl border-2 border-line bg-panel px-4 py-4"
          />
        </label>

        <button
          onClick={build}
          disabled={loading}
          className="w-full rounded-2xl bg-go py-5 text-lg font-bold text-ink disabled:opacity-60"
        >
          {loading ? "Building your workout…" : "Build my workout"}
        </button>
        {error && <p role="alert" className="text-ready">{error}</p>}
      </div>
    </main>
  );
}