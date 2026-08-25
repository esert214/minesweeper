"use client";
import { useEffect, useState } from "react";
import type { Difficulty } from "@/lib/game";

type Entry = { nickname: string; time: number; createdAt: string; difficulty: string };

export function Leaderboard({ difficulty }: { difficulty: Difficulty }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchBoard() {
    setLoading(true);
    try {
      const res = await fetch(`/api/leaderboard?difficulty=${difficulty}`, { cache: "no-store" });
      const data = await res.json();
      setEntries(data.entries ?? []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty]);

  return (
    <div className="win-outset p-2 w-full">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold text-[12px]">🏆 排行榜 — {difficulty} — Top 20</h3>
        <button
          onClick={fetchBoard}
          className="win-outset active:win-inset px-2 py-0.5 text-[11px]"
        >
          重新整理
        </button>
      </div>
      <div className="win-field-inset bg-white p-0 max-h-[260px] overflow-auto">
        <table className="w-full text-[12px] border-collapse">
          <thead className="sticky top-0 bg-[#c0c0c0]">
            <tr>
              <th className="text-left px-2 py-1 border-b border-[#808080] w-8">#</th>
              <th className="text-left px-2 py-1 border-b border-[#808080]">暱稱</th>
              <th className="text-right px-2 py-1 border-b border-[#808080] w-16">秒數</th>
              <th className="text-right px-2 py-1 border-b border-[#808080] w-24">日期</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-2 py-3 text-center text-[#808080]">
                  載入中...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-2 py-3 text-center text-[#808080]">
                  尚無紀錄，成為第一名吧！
                </td>
              </tr>
            ) : (
              entries.map((e, i) => (
                <tr key={`${e.nickname}-${e.createdAt}-${i}`} className={i % 2 === 0 ? "bg-white" : "bg-[#efefef]"}>
                  <td className="px-2 py-1">{i + 1}</td>
                  <td className="px-2 py-1 truncate max-w-[120px]">{e.nickname}</td>
                  <td className="px-2 py-1 text-right font-bold">{e.time}s</td>
                  <td className="px-2 py-1 text-right text-[#555]">
                    {new Date(e.createdAt).toLocaleDateString("zh-TW")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-[#555] mt-1">
        本地未設定 KV 時為記憶體排行榜（重啟後清空）；部署到 Vercel 並綁定 KV 後即為永久全球榜。
      </p>
    </div>
  );
}
