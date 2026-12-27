"use client";

import { useState } from "react";

export const field = "w-full rounded-2xl border-2 border-line bg-panel px-4 py-4";

export default function PasswordField({ name, label, isNew }: { name: string; label: string; isNew: boolean }) {
  const [show, setShow] = useState(false);

  return (
    <label className="block">
      <span className="mb-1 block text-sm text-mute">{label}</span>
      <span className="relative block">
        <input
          name={name} type={show ? "text" : "password"} required minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} className={`${field} pr-20`}
        />
        <button type="button" onClick={() => setShow(!show)} className="btn btn-quiet absolute inset-y-1 right-1 min-h-0 rounded-xl px-3 py-0 text-sm">
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}