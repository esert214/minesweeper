"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Board } from "@/components/Board";
import { Header } from "@/components/Header";
import { Leaderboard } from "@/components/Leaderboard";
import {
  createEmptyBoard,
  placeMines,
  revealCell,
  toggleFlag,
  chordReveal,
  checkWon,
  countFlags,
  revealAllMines,
  DIFFICULTY_CONFIG,
  type Difficulty,
  type Board as BoardType,
  type GameStatus,
} from "@/lib/game";
import { getBest, setBest } from "@/lib/storage";

export default function Home() {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const [board, setBoard] = useState<BoardType>(() =>
    createEmptyBoard(cfg.rows, cfg.cols)
  );
  const [status, setStatus] = useState<GameStatus>("ready");
  const [time, setTime] = useState(0);
  const [hitPos, setHitPos] = useState<[number, number] | null>(null);
  const [showWinDialog, setShowWinDialog] = useState(false);
  const [nickname, setNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [best, setBestState] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const minesLeft = cfg.mines - countFlags(board);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    startTimeRef.current = Date.now() - time * 1000;
    timerRef.current = setInterval(() => {
      if (startTimeRef.current == null) return;
      const s = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setTime(Math.min(999, s));
    }, 200);
  }, [time]);

  const reset = useCallback(
    (nextDiff?: Difficulty) => {
      const d = nextDiff ?? difficulty;
      const c = DIFFICULTY_CONFIG[d];
      setBoard(createEmptyBoard(c.rows, c.cols));
      setStatus("ready");
      setTime(0);
      setHitPos(null);
      setShowWinDialog(false);
      stopTimer();
      startTimeRef.current = null;
      if (nextDiff) setDifficulty(nextDiff);
      // refresh best
      const b = getBest(d);
      setBestState(b?.time ?? null);
    },
    [difficulty, stopTimer]
  );

  useEffect(() => {
    const b = getBest(difficulty);
    setBestState(b?.time ?? null);
  }, [difficulty]);

  // cleanup timer on unmount
  useEffect(() => () => stopTimer(), [stopTimer]);

  const handleReveal = (r: number, c: number) => {
    if (status === "won" || status === "lost") return;
    let next = board;
    let nextStatus: GameStatus = status;

    if (status === "ready") {
      // place mines now, safe area = clicked cell 3x3
      const empty = createEmptyBoard(cfg.rows, cfg.cols);
      next = placeMines(empty, cfg.mines, r, c);
      nextStatus = "playing";
      setStatus("playing");
      startTimer();
    }

    // if flagged, ignore
    if (next[r][c].flagged) return;

    const after = revealCell(next, r, c);
    const hitMine = after[r][c].isMine && after[r][c].revealed;

    if (hitMine) {
      const revealed = revealAllMines(after, r, c);
      setBoard(revealed);
      setHitPos([r, c]);
      setStatus("lost");
      stopTimer();
      return;
    }

    if (checkWon(after)) {
      // flag all mines visually
      const wonBoard = after.map((row) =>
        row.map((cell) => (cell.isMine ? { ...cell, flagged: true } : cell))
      );
      setBoard(wonBoard);
      setStatus("won");
      stopTimer();
      // compute final time
      const finalTime = startTimeRef.current
        ? Math.min(999, Math.floor((Date.now() - startTimeRef.current) / 1000))
        : time;
      setTime(finalTime);
      const prevBest = getBest(difficulty);
      const updated = setBest(difficulty, finalTime);
      if (updated) setBestState(updated.time);
      // show dialog even if not personal best, still allow submit
      setShowWinDialog(true);
      return;
    }

    setBoard(after);
    if (nextStatus !== status) setStatus(nextStatus);
  };

  const handleFlag = (r: number, c: number) => {
    if (status === "won" || status === "lost") return;
    // allow flag even before first reveal? but mines not placed yet -> postpone? We'll allow but won't count until placed.
    // If still ready, place board first then flag? Simplify: flag only after playing or ready (no mines yet -> flag is ok, but we need board with mines later)
    // For ready state, we keep empty board flag; on first reveal we preserve flags? simpler: disallow flag before first click.
    if (status === "ready") return;
    setBoard((b) => toggleFlag(b, r, c));
  };

  const handleChord = (r: number, c: number) => {
    if (status !== "playing") return;
    setBoard((b) => {
      const next = chordReveal(b, r, c);
      if (next === b) return b;
      // check if chord hit mine
      let hit: [number, number] | null = null;
      for (let rr = 0; rr < next.length; rr++) {
        for (let cc = 0; cc < next[0].length; cc++) {
          if (next[rr][cc].isMine && next[rr][cc].revealed) {
            hit = [rr, cc];
            break;
          }
        }
        if (hit) break;
      }
      if (hit) {
        const revealed = revealAllMines(next, hit[0], hit[1]);
        setHitPos(hit);
        setStatus("lost");
        stopTimer();
        return revealed;
      }
      if (checkWon(next)) {
        const wonBoard = next.map((row) =>
          row.map((cell) => (cell.isMine ? { ...cell, flagged: true } : cell))
        );
        setStatus("won");
        stopTimer();
        const finalTime = startTimeRef.current
          ? Math.min(999, Math.floor((Date.now() - startTimeRef.current) / 1000))
          : time;
        setTime(finalTime);
        setBest(difficulty, finalTime);
        const b = getBest(difficulty);
        setBestState(b?.time ?? null);
        setShowWinDialog(true);
        return wonBoard;
      }
      return next;
    });
  };

  const submitScore = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const body = {
        nickname: nickname.trim() || "Anonymous",
        difficulty,
        time,
      };
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(j.error === "too_fast" ? "提交太快，請稍後再試" : "提交失敗");
      } else {
        setShowWinDialog(false);
        // trigger leaderboard refresh by remount key via difficulty toggle
        // force reload via dispatch event
        window.dispatchEvent(new CustomEvent("ms-refresh"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[980px]">
      {/* Title bar */}
      <div className="win-outset">
        <div className="win-title px-1.5 py-1 flex items-center justify-between text-[13px]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[#c0c0c0] border border-black/30 inline-block" />
            踩地雷 — Windows 復古版
          </span>
          <span className="flex gap-1">
            <span className="win-outset w-4 h-4 flex items-center justify-center text-black bg-[#c0c0c0] text-[10px] leading-none">
              _
            </span>
            <span className="win-outset w-4 h-4 flex items-center justify-center text-black bg-[#c0c0c0] text-[10px] leading-none">
              □
            </span>
            <span className="win-outset w-4 h-4 flex items-center justify-center text-black bg-[#c0c0c0] text-[10px] leading-none">
              ×
            </span>
          </span>
        </div>

        <div className="p-2 md:p-3 bg-[#c0c0c0]">
          {/* Menu */}
          <div className="flex flex-wrap items-center gap-2 mb-2 text-[12px]">
            <span className="font-bold">遊戲</span>
            <select
              value={difficulty}
              onChange={(e) => reset(e.target.value as Difficulty)}
              className="win-field-inset px-1 py-0.5 bg-white text-black outline-none"
            >
              <option value="easy">{DIFFICULTY_CONFIG.easy.label}</option>
              <option value="medium">{DIFFICULTY_CONFIG.medium.label}</option>
              <option value="hard">{DIFFICULTY_CONFIG.hard.label}</option>
            </select>
            <button
              onClick={() => reset()}
              className="win-outset active:win-inset px-2 py-0.5"
            >
              新遊戲
            </button>
            <span className="ml-auto text-[#000080] hidden sm:inline">
              左鍵揭開 · 右鍵旗標 · 中鍵/雙擊展開 · 首點保護
            </span>
          </div>

          <div className="flex flex-col lg:flex-row gap-3 items-start justify-center">
            {/* Game window */}
            <div className="win-outset p-2 mx-auto lg:mx-0">
              <Header minesLeft={minesLeft} time={time} status={status} onReset={() => reset()} />
              <Board
                board={board}
                status={status}
                onReveal={handleReveal}
                onFlag={handleFlag}
                onChord={handleChord}
                hitPos={hitPos}
              />
              <div className="flex justify-between items-center mt-2 text-[11px] text-[#404040]">
                <span>
                  狀態:{" "}
                  {status === "ready"
                    ? "準備"
                    : status === "playing"
                    ? "遊戲中"
                    : status === "won"
                    ? "勝利！"
                    : "踩雷！"}
                </span>
                <span>
                  最佳: {best != null ? `${best}s` : "—"} · 剩餘雷: {minesLeft}
                </span>
              </div>
            </div>

            {/* Side panel */}
            <div className="flex-1 w-full lg:max-w-[340px] flex flex-col gap-3">
              <div className="win-outset p-2">
                <h3 className="font-bold mb-1">說明</h3>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] leading-snug text-[#222]">
                  <li>首點必開且 3×3 無雷，安心開局。</li>
                  <li>數字 = 周圍 8 格地雷數；右鍵插旗，中鍵/點數字展開。</li>
                  <li>計時從首點開始，最佳紀錄存於本機。</li>
                  <li>勝利後可提交到全球 Top 20 排行榜。</li>
                </ul>
              </div>
              <Leaderboard difficulty={difficulty} />
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-white/90 mt-3">
        © {new Date().getFullYear()} Minesweeper Retro · 部署到 Vercel 即支援永久排行榜（需綁定 KV）
      </p>

      {/* Win dialog */}
      {showWinDialog && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="win-outset max-w-[360px] w-full">
            <div className="win-title px-2 py-1 text-[13px] flex justify-between items-center">
              <span>勝利！</span>
              <button
                onClick={() => setShowWinDialog(false)}
                className="win-outset w-5 h-5 flex items-center justify-center text-black bg-[#c0c0c0] text-xs"
              >
                ×
              </button>
            </div>
            <div className="p-3 bg-[#c0c0c0] space-y-3">
              <p className="text-[13px] font-bold text-center">
                難度 {difficulty} · 用時 {time}s
                {best != null && time === best ? " — 新最佳！" : ""}
              </p>
              <div className="flex gap-2 items-center">
                <label className="text-[12px] shrink-0">暱稱</label>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.slice(0, 12))}
                  placeholder="Anonymous（可留空）"
                  maxLength={12}
                  className="win-field-inset flex-1 px-2 py-1 bg-white outline-none text-[12px]"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowWinDialog(false)}
                  className="win-outset px-3 py-1 text-[12px]"
                >
                  取消
                </button>
                <button
                  onClick={submitScore}
                  disabled={submitting}
                  className="win-outset active:win-inset px-3 py-1 text-[12px] font-bold disabled:opacity-50"
                >
                  {submitting ? "提交中..." : "提交到排行榜"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
