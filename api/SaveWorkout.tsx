"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushWorkouts, queueWorkout } from "@/lib/pending";
import { supabase, useUser } from "@/lib/supabase";
import SignIn from "../app/SignIn";

type Props = { minutes: number; sets: number; exercises: string[] };

export default function SaveWorkout({ minutes, sets, exercises }: Props) {
  const user = useUser();
  const [status, setStatus] = useState<"saving" | "saved" | "failed">("saving");
  const queued = useRef(false);

  const save = useCallback(() => {
    void flushWorkouts().then((ok) => setStatus(ok ? "saved" : "failed"));
  }, []);

  useEffect(() => {
    if (queued.current || !supabase) return;
    queued.current = true;
    queueWorkout({ minutes, sets, exercises });
  }, [minutes, sets, exercises]);

  useEffect(() => {
    if (user) save();
  }, [user, save]);

  if (!supabase || user === undefined) return null;

  if (!user)
    return (
      <section className="space-y-3">
        <p className="font-semibold">Sign in to save this workout.</p>
        <SignIn />
      </section>
    );

  return (
    <p role="status" className="text-mute">
      {status === "saving" && "Saving…"}
      {status === "saved" && <>Saved. <Link href="/history" className="text-go underline">See your history</Link></>}
      {status === "failed" && (
        <>
          Couldn&apos;t save this workout.{" "}
          <button onClick={() => { setStatus("saving"); save(); }} className="text-ready underline">Try again</button>
        </>
      )}
    </p>
  );
}