/** Milliseconds per second. */
const SECOND_MS = 1000;

/** Seconds per minute and minutes per hour. */
const SIXTY = 60;

/** Playing time as m:ss, or h:mm:ss from one hour on. */
export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / SECOND_MS);
  const seconds = String(totalSeconds % SIXTY).padStart(2, "0");
  const totalMinutes = Math.floor(totalSeconds / SIXTY);
  const hours = Math.floor(totalMinutes / SIXTY);
  const minutes = totalMinutes % SIXTY;

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** Date and time in the device locale. */
export function formatDate(time: number): string {
  return new Date(time).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}
