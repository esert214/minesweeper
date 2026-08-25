import type { Difficulty } from "./game";

export type BestRecord = { time: number; date: string };

export function getBest(difficulty: Difficulty): BestRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`ms-best-${difficulty}`);
    if (!raw) return null;
    return JSON.parse(raw) as BestRecord;
  } catch {
    return null;
  }
}

export function setBest(difficulty: Difficulty, time: number) {
  if (typeof window === "undefined") return;
  const cur = getBest(difficulty);
  if (cur && cur.time <= time) return cur;
  const rec: BestRecord = { time, date: new Date().toISOString() };
  localStorage.setItem(`ms-best-${difficulty}`, JSON.stringify(rec));
  return rec;
}

export function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
