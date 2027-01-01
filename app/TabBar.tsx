"use client";

import Link from "next/link";
import { useId, useRef } from "react";

const TABS = [
  ["/", "Home", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"],
  ["/strength", "Workouts", "M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6"],
  ["/history", "Progress", "M5 20v-7M12 20V5M19 20v-11"],
  ["/profile", "Profile", "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6"],
];
const START = [["/strength", "Strength"], ["/calisthenics", "Calisthenics"], ["/run", "Running"]];
const WORKOUTS = START.map(([href]) => href);

export default function TabBar({ current }: { current: string }) {
  // A page kept in the background has its own bar, so each needs its own menu id.
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);

  const tab = ([href, label, icon]: string[]) => {
    const on = current === href || (href === "/strength" && WORKOUTS.includes(current));
    return (
      <li key={href}>
        <Link href={href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-1 pt-2 text-xs font-semibold ${on ? "text-go" : "text-mute"}`}>
          <span className={`grid h-8 w-12 place-items-center rounded-full ${on ? "bg-panel" : ""}`}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={icon} />
            </svg>
          </span>
          {label}
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 h-[calc(4.25rem+env(safe-area-inset-bottom))] border-t border-line bg-ink">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.slice(0, 2).map(tab)}
        <li className="flex justify-center">
          <button popoverTarget={id} aria-label="Start a workout" className="-mt-5 grid h-16 w-16 place-items-center rounded-full border-4 border-ink bg-go text-ink transition active:scale-95">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </li>
        {TABS.slice(2).map(tab)}
      </ul>

      <div id={id} ref={menu} popover="auto" className="rise fixed inset-x-4 bottom-28 top-auto mx-auto w-auto max-w-sm rounded-3xl border border-line bg-panel p-3 text-chalk backdrop:bg-black/60">
        <p className="font-display px-3 py-2 text-2xl font-bold">Start a workout</p>
        {START.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => menu.current?.hidePopover()} className="btn btn-secondary mt-2 w-full">
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
