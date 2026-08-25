import { kv as vercelKv } from "@vercel/kv";

// Fallback in-memory KV for local dev when env not set
type Entry = { nickname: string; time: number; createdAt: string; difficulty: string };

const mem = new Map<string, Entry[]>();

function hasKvEnv(): boolean {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

// Sorted set emulation with memory
export async function getLeaderboard(difficulty: string, limit = 20): Promise<Entry[]> {
  if (hasKvEnv()) {
    try {
      // Use sorted set: key = leaderboard:{difficulty}
      const key = `leaderboard:${difficulty}`;
      // zrange with scores, but kv client exposes zrange; fallback to raw
      const res = await vercelKv.zrange(key, 0, limit - 1, { withScores: false, rev: false } as any);
      // Members are JSON strings
      const entries: Entry[] = [];
      for (const m of res as unknown as string[]) {
        try {
          entries.push(JSON.parse(m));
        } catch {}
      }
      // Ensure sorted by time asc
      entries.sort((a, b) => a.time - b.time);
      return entries.slice(0, limit);
    } catch {
      // fallback to memory
    }
  }
  const arr = mem.get(difficulty) ?? [];
  return [...arr].sort((a, b) => a.time - b.time).slice(0, limit);
}

export async function addLeaderboard(entry: Entry): Promise<void> {
  if (hasKvEnv()) {
    try {
      const key = `leaderboard:${entry.difficulty}`;
      const member = JSON.stringify(entry);
      await vercelKv.zadd(key, { score: entry.time, member });
      // Keep only top 100 to cap storage
      await vercelKv.zremrangebyrank(key, 100, -1).catch(() => {});
      return;
    } catch {}
  }
  const arr = mem.get(entry.difficulty) ?? [];
  arr.push(entry);
  arr.sort((a, b) => a.time - b.time);
  mem.set(entry.difficulty, arr.slice(0, 100));
}
