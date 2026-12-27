"use client";

import { Chevron } from "../BackLink";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabase, useUser } from "@/lib/supabase";
import SignIn from "../SignIn";

export default function Login() {
  const user = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace("/history");
  }, [user, router]);

  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-8">
      <Link href="/" className="btn btn-quiet -ml-3">
        <Chevron />
        Back to workouts
      </Link>
      <header className="space-y-2">
        <h1 className="font-display text-5xl font-bold">Keep your streak.</h1>
        <p className="text-mute">Sign in to save your workouts and see your progress.</p>
      </header>
      {!supabase ? <p className="text-ready">Sign-in isn&apos;t set up yet. Add your Supabase keys and restart.</p> : <SignIn />}
    </main>
  );
}