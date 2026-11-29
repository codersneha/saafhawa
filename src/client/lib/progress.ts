/**
 * The 'I did this today' tracker: which actions were done on which day, kept in localStorage for
 * 30 days, plus the streak.
 */
import { useCallback, useState } from "react";

const KEY = "saafhawa:done:v1";
const KEEP_DAYS = 30;
const DAY_MS = 86_400_000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Action ids ticked off, by local date (`YYYY-MM-DD`). Kept in this browser only. */
export type DoneLog = Record<string, string[]>;

/** Local calendar date as `YYYY-MM-DD`. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function shiftDay(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  return dayKey(
    new Date(new Date(year ?? 0, (month ?? 1) - 1, day ?? 1).getTime() + days * DAY_MS),
  );
}

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => typeof id === "string" && id.length <= 40);
}

/** Reads the log, dropping anything malformed. Storage can be blocked, so failures give an empty log. */
export function loadLog(): DoneLog {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    if (typeof parsed !== "object" || parsed === null) return {};
    const valid = Object.entries(parsed).filter(
      (entry): entry is [string, string[]] => DAY_PATTERN.test(entry[0]) && isIdList(entry[1]),
    );
    return Object.fromEntries(valid);
  } catch {
    return {};
  }
}

function saveLog(log: DoneLog): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    // Blocked storage: ticks still work for this visit.
  }
}

/** Ticks or unticks an action for a day and forgets days older than a month. Pure. */
export function toggleDone(log: DoneLog, day: string, id: string): DoneLog {
  const current = log[day] ?? [];
  const nextIds = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  const oldest = shiftDay(day, -KEEP_DAYS);
  const next = Object.fromEntries(Object.entries(log).filter(([d]) => d > oldest && d !== day));
  return nextIds.length > 0 ? { ...next, [day]: nextIds } : next;
}

/** Consecutive days with at least one action done, ending today (or yesterday if today is empty). */
export function streakOf(log: DoneLog, today: string): number {
  let day = (log[today]?.length ?? 0) > 0 ? today : shiftDay(today, -1);
  let streak = 0;
  while ((log[day]?.length ?? 0) > 0) {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}

/** What components need from the tracker: today's done set, the streak and a toggle. */
export interface DoneTracker {
  done: ReadonlySet<string>;
  streak: number;
  toggle: (id: string) => void;
}

const systemNow = (): Date => new Date();

/** Today's ticked actions and the streak, persisted in localStorage. */
export function useDoneLog(now: () => Date = systemNow): DoneTracker {
  const [log, setLog] = useState(loadLog);
  const today = dayKey(now());
  const toggle = useCallback(
    (id: string) =>
      setLog((previous) => {
        const next = toggleDone(previous, dayKey(now()), id);
        saveLog(next);
        return next;
      }),
    [now],
  );
  return { done: new Set(log[today] ?? []), streak: streakOf(log, today), toggle };
}
