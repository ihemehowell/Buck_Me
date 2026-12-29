"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useProfile } from "@/lib/profile";
import { PLANS, addPoint, clock, segments, type Point, type Segment } from "@/lib/run";
import AccountLink from "./AccountLink";
import { Pause, Play } from "./Icons";
import ModeNav from "./ModeNav";
import SaveWorkout from "./SaveWorkout";

const LABEL = { warmup: "Warm up: walk briskly", run: "Run", walk: "Walk", cooldown: "Cool down: walk" };
const COLOR = { warmup: "var(--color-ready)", run: "var(--color-go)", walk: "var(--color-rest)", cooldown: "var(--color-rest)" };

type Result = { minutes: number; sets: number; exercises: string[]; seconds: number; km: number };

function Active({ plan, onDone, onCancel }: { plan: Segment[] | null; onDone: (r: Result) => void; onCancel: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const [distance, setDistance] = useState(0);
  const [gps, setGps] = useState<"waiting" | "on" | "off">("waiting");
  const banked = useRef(0); // milliseconds counted before the last pause
  const since = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const finished = useRef(false);

  // Which part of the plan the clock is in.
  let index = 0;
  let before = 0;
  while (plan && index < plan.length && elapsed >= before + plan[index].seconds) before += plan[index++].seconds;
  const current = plan?.[index];

  function finish(seconds: number) {
    if (finished.current) return;
    finished.current = true;
    const km = Math.round(distance / 10) / 100;
    let passed = 0;
    let runs = 0;
    for (const s of plan ?? []) {
      if (s.kind === "run" && seconds > passed) runs++;
      passed += s.seconds;
    }
    onDone({
      seconds,
      km,
      minutes: Math.min(600, Math.max(1, Math.round(seconds / 60))),
      sets: Math.max(1, runs),
      exercises: [km > 0 ? `Run ${km} km` : "Run"],
    });
  }

  useEffect(() => {
    if (!running) return;
    since.current = Date.now();
    // Read from the real clock, so time stays right if the browser slows the tab down.
    const id = setInterval(() => setElapsed((banked.current + Date.now() - since.current) / 1000), 250);
    return () => {
      clearInterval(id);
      banked.current += Date.now() - since.current;
    };
  }, [running]);

  useEffect(() => {
    if (!running || !("geolocation" in navigator)) return;
    let last: Point | null = null; // starts fresh after a pause
    const watch = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const result = addPoint(last, { lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy, time: timestamp });
        last = result.last;
        if (last) setGps("on");
        if (result.added) setDistance((d) => d + result.added);
      },
      (error) => error.code === error.PERMISSION_DENIED && setGps("off"),
      { enableHighAccuracy: true, maximumAge: 0 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [running]);

  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const keepAwake = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock?.request("screen").then((l) => (lock = l), () => {});
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    window.scrollTo(0, 0);
    audio.current = new AudioContext(); // opened by the Start tap
    return () => {
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release();
      void audio.current?.close();
    };
  }, []);

  // Beep when the next part starts.
  useEffect(() => {
    const ctx = audio.current;
    if (!ctx || index === 0) return;
    const osc = ctx.createOscillator();
    osc.frequency.value = current?.kind === "run" ? 1320 : 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }, [index, current?.kind]);

  useEffect(() => {
    if (plan && index >= plan.length) finish(before);
  });

  const color = current ? COLOR[current.kind] : "var(--color-go)";
  const km = distance / 1000;
  const pace = km >= 0.1 ? clock(elapsed / km) : "--";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between gap-8 px-5 py-6 text-center">
      <div>
        <p key={index} style={{ color }} className="rise font-display text-4xl font-bold">
          {current ? LABEL[current.kind] : "Free run"}
        </p>
        {plan && <p className="mt-1 text-mute">Part {Math.min(index + 1, plan.length)} of {plan.length}</p>}
      </div>

      <div role="timer">
        <p style={{ color }} className="font-display text-8xl font-bold leading-none tabular-nums">
          {clock(current ? Math.ceil(before + current.seconds - elapsed) : elapsed)}
        </p>
        <p className="text-mute">{current ? `left. ${clock(elapsed)} total` : "time"}</p>
        {plan?.[index + 1] && <p className="mt-2 text-mute">Next: {LABEL[plan[index + 1].kind]}</p>}
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-panel p-4">
          <dt className="text-sm text-mute">Distance (km)</dt>
          <dd className="font-display text-4xl font-bold tabular-nums">{gps === "on" ? km.toFixed(2) : "--"}</dd>
        </div>
        <div className="rounded-2xl bg-panel p-4">
          <dt className="text-sm text-mute">Pace per km</dt>
          <dd className="font-display text-4xl font-bold tabular-nums">{pace}</dd>
        </div>
      </dl>

      <div className="space-y-3">
        <p className="text-sm text-mute">
          {gps === "off"
            ? "Location is blocked, so distance isn't measured. The timer still works."
            : "Keep this screen open. Distance stops counting if your phone locks."}
        </p>
        <button style={{ "--btn": color } as React.CSSProperties} className="btn btn-primary btn-lg w-full" onClick={() => setRunning(!running)}>
          {running ? <Pause /> : <Play />}
          {running ? "Pause" : "Resume"}
        </button>
        <button
          className="btn btn-secondary w-full"
          onClick={() => {
            if (!window.confirm("Finish this run?")) return;
            // Under a minute isn't worth saving.
            if (elapsed < 60) onCancel();
            else finish(elapsed);
          }}
        >
          Finish run
        </button>
      </div>
    </main>
  );
}

export default function Run() {
  const profile = useProfile();
  const [mode, setMode] = useState<"guided" | "free">("guided");
  const [active, setActive] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const plan = PLANS[profile.level];
  const total = segments(profile.level).reduce((sum, s) => sum + s.seconds, 0);

  if (active)
    return (
      <Active
        plan={mode === "guided" ? segments(profile.level) : null}
        onCancel={() => setActive(false)}
        onDone={(r) => {
          setResult(r);
          setActive(false);
          window.scrollTo(0, 0);
        }}
      />
    );

  if (result)
    return (
      <main className="rise mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-8">
        <h1 className="font-display text-6xl font-bold leading-none">Run done.</h1>
        <p className="text-lg text-mute">
          {clock(result.seconds)}
          {result.km > 0 && ` and ${result.km} km`}.
        </p>
        <SaveWorkout minutes={result.minutes} sets={result.sets} exercises={result.exercises} />
        <button onClick={() => setResult(null)} className="btn btn-primary btn-lg">
          Back to running
        </button>
      </main>
    );

  const card = (id: "guided" | "free", title: string, detail: string) => (
    <button
      aria-pressed={mode === id}
      onClick={() => setMode(id)}
      className={`tile w-full rounded-2xl border-2 p-5 text-left ${mode === id ? "border-go bg-go text-ink" : "border-line bg-panel"}`}
    >
      <span className="font-display block text-2xl font-bold">{title}</span>
      <span className="block">{detail}</span>
    </button>
  );

  return (
    <main className="mx-auto max-w-2xl px-5">
      <div className="flex items-center justify-between py-4">
        <Image src="/logo.svg" alt="BUCKMe" width={135} height={40} priority className="h-9 w-auto" />
        <AccountLink />
      </div>
      <ModeNav current="/run" />

      <h1 className="font-display mt-8 text-4xl font-bold leading-none md:text-6xl">Get moving.</h1>
      <div className="mt-6 space-y-3">
        {card("guided", "Guided intervals", `${plan.name}, ${plan.rounds} times. About ${Math.round(total / 60)} minutes with warm up and cool down.`)}
        {card("free", "Free run", "Just time, distance and pace. Stop when you like.")}
      </div>
      <p className="mt-4 text-sm text-mute">Intervals follow your level, which is set to {profile.level}.</p>
      {profile.limits.includes("knees") && (
        <p className="mt-2 text-sm text-ready">You chose to go easy on your knees. Walk the run parts if they hurt.</p>
      )}

      <div className="sticky bottom-0 bg-ink py-5">
        <button onClick={() => setActive(true)} className="btn btn-primary btn-lg w-full">
          <Play />
          Start run
        </button>
      </div>
    </main>
  );
}
