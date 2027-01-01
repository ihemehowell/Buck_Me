"use client";

import { useEffect, useRef, useState } from "react";
import SaveWorkout from "./SaveWorkout";
import { Check, Pause, Play } from "./Icons";
import { useCountdown } from "../api/useCountdown";

export type Exercise = {
  name: string;
  area: string;
  unit: string;
  amount: number;
  cue: string;
  steps: string[];
};

export type Workout = {
  sets: number;
  rest: number;
  source: "jimmy" | "rules" | "plan";
  tip: string;
  exercises: Exercise[];
};

type Phase = "work" | "ready" | "hold" | "rest";

type Props = {
  workout: Workout;
  startStep: number;
  spent: number; // milliseconds already trained before leaving
  onProgress: (step: number, spent: number) => void;
  onExit: () => void;
};

export default function Session({ workout, startStep, spent, onProgress, onExit }: Props) {
  const [step, setStep] = useState(startStep);
  const [phase, setPhase] = useState<Phase>("work");
  const [length, setLength] = useState(1);
  const [minutes, setMinutes] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const startedAt = useRef(0);
  const total = workout.exercises.length * workout.sets;

  function beep(freq: number, seconds = 0.12) {
    const ctx = audio.current;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  // Browsers only allow sound after a tap, so this runs from the buttons.
  function unlockSound() {
    audio.current ??= new AudioContext();
    void audio.current.resume();
  }

  const timer = useCountdown(() => {
    beep(1320, 0.4);
    if (phase === "ready") run("hold", exercise.amount);
    else if (phase === "hold") finishSet();
    else setPhase("work");
  });

  function run(next: Phase, seconds: number) {
    setPhase(next);
    setLength(seconds);
    timer.start(seconds);
  }

  function finishSet() {
    unlockSound();
    setStep(step + 1);
    onProgress(step + 1, Date.now() - startedAt.current);
    if (step + 1 < total) run("rest", workout.rest);
    else {
      timer.stop();
      setMinutes(Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)));
    }
  }

  useEffect(() => {
    startedAt.current = Date.now() - spent;
    // Keep the screen on during the workout, where the browser supports it.
    let lock: WakeLockSentinel | undefined;
    const keepAwake = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock?.request("screen").then((l) => (lock = l), () => {});
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release();
    };
  }, [spent]);

  // Each new set, and the finish screen, starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (timer.running && timer.left > 0 && timer.left <= 3) beep(880);
  }, [timer.left, timer.running]);

  if (step >= total) {
    return (
      <main className="rise mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-8">
        <svg viewBox="0 0 100 100" className="h-28 w-28 text-go" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="50" cy="50" r="45" pathLength="100" className="draw" transform="rotate(-90 50 50)" />
          <path d="M30 52l14 14 27-30" pathLength="100" className="draw" />
        </svg>
        <h1 className="font-display text-6xl font-bold leading-none">Workout done.</h1>
        <p className="text-lg text-mute">
          {total} sets of {workout.exercises.length} exercises in about {minutes} min.
        </p>
        <SaveWorkout minutes={minutes} sets={total} exercises={workout.exercises.map((e) => e.name)} />
        <button onClick={onExit} className="btn btn-primary btn-lg">
          Plan another workout
        </button>
      </main>
    );
  }

  const exercise = workout.exercises[Math.floor(step / workout.sets)];
  const set = (step % workout.sets) + 1;
  const timed = exercise.unit === "seconds";
  const counting = phase !== "work";
  const color = { work: "var(--color-go)", hold: "var(--color-go)", ready: "var(--color-ready)", rest: "var(--color-rest)" }[phase];
  const heading = { work: `Set ${set} of ${workout.sets}`, ready: "Get into position", hold: "Go", rest: "Rest. Up next:" }[phase];
  const main = "btn btn-primary btn-lg w-full";
  const second = "btn btn-secondary w-full";

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col px-5 py-5">
      <header className="space-y-3">
        <div className="flex items-center justify-between text-sm text-mute">
          <span>Exercise {Math.floor(step / workout.sets) + 1} of {workout.exercises.length}</span>
          <button
            onClick={() => window.confirm("Leave this workout? Your progress is saved for today.") && onExit()}
            className="btn btn-quiet btn-danger -mr-3"
          >
            Leave workout
          </button>
        </div>
        <div className="flex gap-1" role="progressbar" aria-label="Sets done" aria-valuenow={step} aria-valuemax={total}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < step ? "bg-go" : "bg-line"}`} />
          ))}
        </div>
      </header>

      <div className="grid flex-1 content-center gap-8 py-8 md:grid-cols-2 md:gap-12">
        <section className="flex flex-col items-center gap-5 text-center">
          <p style={{ color }} className="font-semibold">{heading}</p>
          <h1 key={exercise.name} className="rise font-display text-5xl font-bold leading-none">{exercise.name}</h1>

          <div className="relative grid aspect-square w-64 place-items-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r="45" fill="none" strokeWidth="6" className="stroke-line" />
              <circle
                cx="50" cy="50" r="45" fill="none" strokeWidth="6" strokeLinecap="round"
                stroke={color} pathLength="100" strokeDasharray="100"
                strokeDashoffset={counting ? 100 - Math.min(1, timer.left / length) * 100 : 0}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear"
              />
            </svg>
            <div role="timer" key={phase} className="rise">
              <p
                style={{ color }}
                className={`font-display text-8xl font-bold leading-none tabular-nums ${timer.running && timer.left <= 3 ? "beat" : ""}`}
              >
                {counting ? timer.left : exercise.amount}
              </p>
              <p className="text-mute">{counting || timed ? "seconds" : "reps"}</p>
            </div>
          </div>

          <div className="w-full max-w-sm space-y-3">
            {phase === "work" && (
              <button
                className={main}
                onClick={() => {
                  unlockSound();
                  if (timed) run("ready", 3);
                  else finishSet();
                }}
              >
                {timed ? <Play /> : <Check />}
                {timed ? "Start timer" : "Set done"}
              </button>
            )}
            {counting && (
              <button
                style={{ "--btn": color } as React.CSSProperties}
                className={main}
                onClick={() => (timer.running ? timer.pause() : timer.resume())}
              >
                {timer.running ? <Pause /> : <Play />}
                {timer.running ? "Pause" : "Resume"}
              </button>
            )}
            {phase === "rest" && (
              <div className="flex gap-3">
                <button className={second} onClick={() => { timer.add(15); setLength(length + 15); }}>
                  Add 15 seconds
                </button>
                <button className={second} onClick={() => { timer.stop(); setPhase("work"); }}>
                  Skip rest
                </button>
              </div>
            )}
            {(phase === "ready" || phase === "hold") && (
              <button className={second} onClick={() => { timer.stop(); setPhase("work"); }}>
                Restart set
              </button>
            )}
          </div>
        </section>

        <section className="self-center rounded-3xl bg-panel p-6">
          <h2 className="font-display text-2xl font-bold">How to do it</h2>
          <ol className="mt-4 space-y-3">
            {exercise.steps.map((text, i) => (
              <li key={text} className="flex gap-3">
                <span className="font-display text-xl font-bold text-go">{i + 1}</span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-line pt-4 text-mute">{exercise.cue}</p>
        </section>
      </div>
    </main>
  );
}
