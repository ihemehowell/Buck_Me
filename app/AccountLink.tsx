"use client";

import Link from "next/link";
import { useEffect } from "react";
import { flushWorkouts } from "@/lib/pending";
import { useUser } from "@/lib/supabase";

export default function AccountLink() {
  const user = useUser();

  useEffect(() => {
    if (user) void flushWorkouts();
  }, [user]);

  const initial = user?.email?.[0].toUpperCase();

  return (
    <Link
      href={user ? "/history" : "/login"}
      aria-label={user ? "Your account and history" : "Sign in or create an account"}
      className="flex h-11 w-30 items-center gap-2 rounded-full border-2 border-line bg-panel pl-1 pr-4 font-semibold hover:border-mute"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-go text-ink">
        {initial ?? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
          </svg>
        )}
      </span>
      {user ? "History" : "Sign in"}
    </Link>
  );
}