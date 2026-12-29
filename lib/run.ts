export type Segment = { kind: "warmup" | "run" | "walk" | "cooldown"; seconds: number };
export type Point = { lat: number; lon: number; accuracy: number; time: number };

export const PLANS = {
  beginner: { name: "Run 1 minute, walk 90 seconds", run: 60, walk: 90, rounds: 8 },
  intermediate: { name: "Run 5 minutes, walk 1 minute", run: 300, walk: 60, rounds: 4 },
  expert: { name: "Fast 3 minutes, easy 2 minutes", run: 180, walk: 120, rounds: 6 },
};

export function segments(level: keyof typeof PLANS): Segment[] {
  const { run, walk, rounds } = PLANS[level];
  return [
    { kind: "warmup", seconds: 300 },
    ...Array.from({ length: rounds }, (): Segment[] => [
      { kind: "run", seconds: run },
      { kind: "walk", seconds: walk },
    ]).flat(),
    { kind: "cooldown", seconds: 300 },
  ];
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function metres(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

/** Adds a GPS reading, ignoring weak signal, jitter while standing and impossible jumps. */
export function addPoint(last: Point | null, next: Point): { last: Point | null; added: number } {
  if (next.accuracy > 30) return { last, added: 0 };
  if (!last) return { last: next, added: 0 };
  const d = metres(last, next);
  if (d < 8) return { last, added: 0 };
  const speed = d / Math.max(1, (next.time - last.time) / 1000);
  return speed > 9 ? { last: next, added: 0 } : { last: next, added: d };
}
