/** Days in a row with a workout, in the person's own time zone. */
export function streak(dates: string[], now = new Date()) {
  const days = new Set(dates.map((d) => new Date(d).toDateString()));
  const day = new Date(now);
  // Today isn't over, so a streak that reached yesterday still counts.
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1);

  let count = 0;
  while (days.has(day.toDateString())) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

/** The longest run of days in a row. */
export function bestStreak(dates: string[]) {
  // Noon avoids clock changes shifting a date.
  const days = [...new Set(dates.map((d) => new Date(d).setHours(12, 0, 0, 0)))].sort((a, b) => a - b);
  let best = 0;
  let count = 0;
  days.forEach((day, i) => {
    count = i && Math.round((day - days[i - 1]) / 86_400_000) === 1 ? count + 1 : 1;
    best = Math.max(best, count);
  });
  return best;
}

/** Monday to Sunday of this week, marked where there was a workout. */
export function week(dates: string[], now = new Date()) {
  const done = new Set(dates.map((d) => new Date(d).toDateString()));
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return ["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return { letter, done: done.has(day.toDateString()), today: day.toDateString() === now.toDateString() };
  });
}
