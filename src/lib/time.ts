// Moments are saved as real times and written the way someone would say them.
export const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);
/** Whole days between two moments, by the calendar rather than by hours. */
export const daysBetween = (a: number, b: number) => Math.round((midnight(b) - midnight(a)) / DAY);

const hour = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const weekday = (at: number) => new Date(at).toLocaleDateString('en-GB', { weekday: 'long' });
export const shortDate = (at: number, now = Date.now()) =>
  new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(new Date(at).getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }) });

/** "Just now", "12 min ago", "Today, 10:42", "Yesterday", "Tuesday", "9 Dec". */
export function when(at: number, now = Date.now()) {
  const gone = now - at;
  if (gone < 2 * MINUTE) return 'Just now';
  if (gone < HOUR) return `${Math.floor(gone / MINUTE)} min ago`;
  const days = daysBetween(at, now);
  if (days <= 0) return `Today, ${hour(at)}`;
  if (days === 1) return 'Yesterday';
  return days < 7 ? weekday(at) : shortDate(at, now);
}
/** The same, to use inside a sentence: "today", "yesterday", "on Tuesday", "on 9 Dec". */
export function onDay(at: number, now = Date.now()) {
  const days = daysBetween(at, now);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 7 ? `on ${weekday(at)}` : `on ${shortDate(at, now)}`;
}

/** A day chosen for a step, as the browser's date box writes it: 2026-12-28. */
export const dayKey = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const dayTime = (key: string) => new Date(`${key}T12:00`).getTime();
/** "Today", "Tomorrow", "Monday", "9 Jan". A day that has gone is only named, never called late. */
export function forDay(key: string, now = Date.now()) {
  const at = dayTime(key);
  const days = daysBetween(now, at);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days > 1 && days < 7 ? weekday(at) : shortDate(at, now);
}

/** "3 min", "32 min", "1 h 5 min". */
export function howLong(seconds: number) {
  const m = Math.max(1, Math.round(seconds / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
}
