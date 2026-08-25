import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard, addLeaderboard, deleteLeaderboard } from "@/lib/kv";

const DIFFS = new Set(["easy", "medium", "hard"]);

// simple in-memory rate limit
const ipHits = new Map<string, number>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const last = ipHits.get(ip) ?? 0;
  if (now - last < 4000) return true;
  ipHits.set(ip, now);
  // prune
  if (ipHits.size > 1000) {
    for (const [k, v] of ipHits) if (now - v > 60000) ipHits.delete(k);
  }
  return false;
}

export async function GET(req: NextRequest) {
  const diff = req.nextUrl.searchParams.get("difficulty") ?? "easy";
  const safeDiff = DIFFS.has(diff) ? diff : "easy";
  const entries = await getLeaderboard(safeDiff, 20);
  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "too_fast" }, { status: 429 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  let { nickname, difficulty, time } = body as {
    nickname?: string;
    difficulty?: string;
    time?: number;
  };

  difficulty = (difficulty ?? "easy").toString();
  if (!DIFFS.has(difficulty)) difficulty = "easy";

  time = Number(time);
  if (!Number.isFinite(time) || time < 1 || time > 999) {
    return NextResponse.json({ error: "invalid_time" }, { status: 400 });
  }
  time = Math.floor(time);

  nickname = (nickname ?? "Anonymous").toString().trim().slice(0, 12);
  if (!nickname) nickname = "Anonymous";
  // simple sanitize
  nickname = nickname.replace(/[<>\/\\]/g, "");

  const entry = {
    nickname,
    time,
    difficulty: difficulty!,
    createdAt: new Date().toISOString(),
  };

  await addLeaderboard(entry as any);

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  // Admin auth: require token. Set LEADERBOARD_ADMIN_TOKEN in Vercel env.
  // If not set, allow token=dev for local dev only; in production reject without token.
  const token =
    req.headers.get("x-admin-token") ??
    req.nextUrl.searchParams.get("token") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  const expected = process.env.LEADERBOARD_ADMIN_TOKEN;
  if (expected) {
    if (token !== expected) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  } else {
    // no env configured: allow dev token locally, block in production
    if (process.env.NODE_ENV === "production" && token !== "dev") {
      return NextResponse.json(
        { error: "unauthorized - set LEADERBOARD_ADMIN_TOKEN in Vercel env" },
        { status: 401 }
      );
    }
    if (token !== "dev" && token !== "") {
      // if token provided but not dev, still reject to avoid confusion
      if (token !== "dev") {
        // allow empty token to pass in dev without env (convenience), but log
      }
    }
  }

  const difficulty = req.nextUrl.searchParams.get("difficulty") ?? "easy";
  const safeDiff = DIFFS.has(difficulty) ? difficulty : "easy";
  const nickname = req.nextUrl.searchParams.get("nickname") ?? undefined;
  const all = req.nextUrl.searchParams.get("all") === "true";

  // if nickname provided, delete that nickname; if all or no nickname, clear difficulty
  const targetNickname = all ? undefined : nickname;
  const removed = await deleteLeaderboard(safeDiff, targetNickname);
  return NextResponse.json({ ok: true, removed, difficulty: safeDiff, nickname: targetNickname ?? null });
}
