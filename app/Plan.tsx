import { Chevron } from "./BackLink";
import type { Workout } from "./Session";

type Props = { workout: Workout; begin: string; onBegin: () => void; onBack: () => void };

export default function Plan({ workout, begin, onBegin, onBack }: Props) {
  return (
    <main className="rise mx-auto max-w-2xl px-5 py-8">
      <button onClick={onBack} className="btn btn-quiet -ml-3">
        <Chevron />
        Change settings
      </button>
      <h1 className="font-display mt-4 text-5xl font-bold leading-none">Your workout</h1>
      <p className="mt-3 text-mute">
        {workout.exercises.length} exercises, {workout.sets} sets each, {workout.rest} seconds rest.
      </p>
      <p className="mt-2 text-mute">
        {workout.source === "plan"
          ? workout.tip
          : workout.source === "jimmy"
          ? `Picked by Jimmy. ${workout.tip}`
          : `Jimmy is unavailable, so this is a standard plan. ${workout.tip}`}
      </p>

      <ul className="mt-6 space-y-3">
        {workout.exercises.map((e) => (
          <li key={e.name} className="rounded-2xl bg-panel">
            <details>
              <summary className="flex cursor-pointer items-center justify-between gap-4 p-5">
                <span>
                  <span className="block font-semibold">{e.name}</span>
                  <span className="text-sm text-mute">Tap for instructions</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="whitespace-nowrap font-display text-2xl font-bold text-go">
                    {e.amount} {e.unit}
                  </span>
                  <svg viewBox="0 0 24 24" className="chevron h-5 w-5 text-mute" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <path d="M5 9l7 7 7-7" />
                  </svg>
                </span>
              </summary>
              <ol className="list-decimal space-y-2 px-5 pb-5 pl-10 text-mute">
                {e.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </details>
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 bg-ink py-5">
        <button onClick={onBegin} className="btn btn-primary btn-lg w-full">
          {begin}
        </button>
      </div>
    </main>
  );
}
