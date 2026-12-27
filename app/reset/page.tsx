"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase, useUser } from "@/lib/supabase";
import PasswordField from "../PasswordField";

export default function ResetPassword() {
  const user = useUser();
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await supabase!.auth.updateUser({ password });
    if (error) setMessage(error.message);
    else setDone(true);
  }

  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-8">
      <h1 className="font-display text-5xl font-bold">New password</h1>
      {user === undefined ? (
        <p className="text-mute">Loading…</p>
      ) : done ? (
        <p>Password changed. <Link href="/history" className="text-go underline">See your history</Link></p>
      ) : !user ? (
        <p>This link has expired or was already used. <Link href="/login" className="text-go underline">Request a new one</Link></p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <PasswordField name="password" label="New password, at least 8 characters" isNew />
          <button className="w-full rounded-2xl bg-go py-4 font-bold text-ink">Save password</button>
          {message && <p role="alert" className="text-ready">{message}</p>}
        </form>
      )}
    </main>
  );
}