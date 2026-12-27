"use client";

import Link from "next/link";
import { useEffect } from "react";
import { flushWorkouts } from "@/lib/pending";
import { supabase, useUser } from "@/lib/supabase";

export default function AccountLink() {
  const user = useUser();

  useEffect(() => {
    if (user) void flushWorkouts();
  }, [user]);

  if (!supabase || user === undefined) return null;

  return (
    <Link href={user ? "/history" : "/login"} className="mt-4 inline-block text-go underline">
      {user ? "Your history" : "Sign in or create an account"}
    </Link>
  );
}
