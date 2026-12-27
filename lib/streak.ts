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
