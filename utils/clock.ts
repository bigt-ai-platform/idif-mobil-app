/**
 * Unified clock service for deterministic time, testing, and fast-forwarding.
 * Used across domain projectors, countdown texts, and expiration checks.
 */

let timeOffsetMs = 0;
const listeners = new Set<() => void>();

export function getClockOffsetMs(): number {
  return timeOffsetMs;
}

export function setClockOffsetMs(offsetMs: number): void {
  timeOffsetMs = offsetMs;
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export function fastForward(days: number): void {
  const addMs = days * 24 * 60 * 60 * 1000;
  setClockOffsetMs(timeOffsetMs + addMs);
}

export function resetClock(): void {
  setClockOffsetMs(0);
}

export function now(): number {
  return Date.now() + timeOffsetMs;
}

export function nowDate(): Date {
  return new Date(now());
}

export function nowIso(): string {
  return nowDate().toISOString();
}

export function isPastDeadline(deadlineIso: string): boolean {
  const deadlineTime = new Date(deadlineIso).getTime();
  if (isNaN(deadlineTime)) return false;
  return now() >= deadlineTime;
}

export function getDaysLeft(deadlineIso: string): number {
  const deadlineTime = new Date(deadlineIso).getTime();
  if (isNaN(deadlineTime)) return 0;
  const diffMs = deadlineTime - now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function subscribeClock(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
