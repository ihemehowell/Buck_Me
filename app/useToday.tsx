"use client";

import { useState } from "react";
import { useProfile } from "@/lib/profile";
import { keep, useSaved, type Saved, type Slot } from "@/lib/today";
import Plan from "./Plan";
import Session, { type Workout } from "./Session";

/** The plan and workout screens, which survive leaving the page. */
export function useToday(slot: Slot) {
  const profile = useProfile();
  const stored = useSaved(slot);
  const [closed, setClosed] = useState(false); // "Change settings" was tapped
  const [active, setActive] = useState<Saved | null>(null);

  // A workout built for another level or sore area no longer fits.
  const fits = [profile.level, profile.age, ...[...profile.limits].sort()].join();
  const saved = stored?.fits === fits ? stored : null;

  function build(workout: Workout) {
    keep(slot, { day: new Date().toDateString(), fits, workout, step: 0, spent: 0 });
    setClosed(false);
    window.scrollTo(0, 0);
  }

  let screen = null;
  if (active)
    screen = (
      <Session
        workout={active.workout}
        startStep={active.step}
        spent={active.spent}
        onProgress={(step, spent) => {
          const finished = step >= active.workout.exercises.length * active.workout.sets;
          keep(slot, finished ? null : { ...active, step, spent });
        }}
        onExit={() => setActive(null)}
      />
    );
  else if (saved && !closed)
    screen = (
      <Plan
        workout={saved.workout}
        begin={saved.step ? "Resume workout" : "Begin workout"}
        onBack={() => {
          setClosed(true);
          window.scrollTo(0, 0);
        }}
        onBegin={() => setActive(saved)}
      />
    );

  const banner = saved && closed && (
    <button onClick={() => setClosed(false)} className="btn btn-secondary rise w-full !justify-between border-go">
      <span>Today&apos;s workout is ready</span>
      <span className="text-go">Open</span>
    </button>
  );

  return { screen, banner, build };
}
