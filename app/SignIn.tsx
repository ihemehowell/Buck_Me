"use client";

import { useEffect, useState } from "react";
import { useNative } from "@/lib/native";
import { supabase } from "@/lib/supabase";
import PasswordField, { field } from "./PasswordField";

type Mode = "signin" | "create" | "forgot";

const ACTION = { signin: "Sign in", create: "Create account", forgot: "Send reset link" };

export default function SignIn() {
  const [mode, setMode] = useState<Mode>("signin");
  const [message, setMessage] = useState({ text: "", ok: false });
  const [busy, setBusy] = useState(false);
  const native = useNative(); // Google blocks sign-in inside app web views

  const fail = (text: string) => setMessage({ text, ok: false });
  const tell = (text: string) => setMessage({ text, ok: true });

  // Shows the reason when Google or an email link sends someone back with an error.
  useEffect(() => {
    void supabase?.auth.initialize().then(({ error }) => error && setMessage({ text: error.message, ok: false }));
  }, []);

  function switchTo(next: Mode) {
    setMode(next);
    setMessage({ text: "", ok: false });
  }

  async function google() {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/history` },
    });
    if (error) {
      fail(error.message);
      setBusy(false);
    }
  }

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    if (mode === "create" && password !== form.get("confirm")) return fail("The passwords don't match.");

    setBusy(true);
    setMessage({ text: "", ok: false });
    const origin = window.location.origin;

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
      if (error) fail(error.message);
      else tell("If that email has an account, a reset link is on its way.");
    } else if (mode === "create") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${origin}/history` },
      });
      if (error) fail(error.message);
      else if (!data.session) tell("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) fail(error.code === "invalid_credentials" ? "Wrong email or password." : error.message);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {mode !== "forgot" && (
        <>
          {native ? (
            <p className="text-sm text-mute">Use your email. Signed up with Google? Tap &quot;Forgot your password?&quot; to set one.</p>
          ) : (
            <>
              <button type="button" onClick={google} disabled={busy} className="btn btn-light w-full">
                Continue with Google
              </button>
              <p className="text-center text-sm text-mute">or use your email</p>
            </>
          )}
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-panel p-1">
            {(["signin", "create"] as const).map((m) => (
              <button
                key={m} type="button" aria-pressed={mode === m} onClick={() => switchTo(m)}
                className={`min-h-12 rounded-xl font-semibold transition active:scale-[0.97] ${mode === m ? "bg-line" : "text-mute hover:text-chalk"}`}
              >
                {ACTION[m]}
              </button>
            ))}
          </div>
        </>
      )}

      <form key={mode} onSubmit={submit} className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm text-mute">Email</span>
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        {mode !== "forgot" && (
          <PasswordField name="password" label={mode === "create" ? "Password, at least 8 characters" : "Password"} isNew={mode === "create"} />
        )}
        {mode === "create" && <PasswordField name="confirm" label="Confirm password" isNew />}
        <button disabled={busy} className="btn btn-primary w-full">
          {busy ? "Please wait…" : ACTION[mode]}
        </button>
      </form>

      {mode !== "create" && (
        <button type="button" onClick={() => switchTo(mode === "forgot" ? "signin" : "forgot")} className="btn btn-quiet w-full">
          {mode === "forgot" ? "Back to sign in" : "Forgot your password?"}
        </button>
      )}
      {message.text && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-go" : "text-ready"}>{message.text}</p>
      )}
    </div>
  );
}
