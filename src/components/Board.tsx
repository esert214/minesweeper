"use client";
import type { Board as BoardType } from "@/lib/game";

export function Board(props: {
  board: BoardType;
  status: string;
  onReveal: (r: number, c: number) => void;
  onFlag: (r: number, c: number) => void;
  onChord: (r: number, c: number) => void;
  hitPos?: [number, number] | null;
}) {
  const { board, onReveal, onFlag, onChord, hitPos } = props;

  return (
    <div className="win-field-inset p-1.5">
      <div
        className="grid gap-0 bg-[#808080] p-[1px]"
        style={{
          gridTemplateColumns: `repeat(${board[0]?.length ?? 9}, minmax(0, 1fr))`,
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isHit = hitPos && hitPos[0] === r && hitPos[1] === c;
            let content: React.ReactNode = null;
            let cls = "cell ";
            if (!cell.revealed) {
              if (cell.flagged) {
                cls += "cell-hidden";
                content = <span className="text-[13px]">🚩</span>;
              } else {
                cls += "cell-hidden";
              }
            } else {
              if (cell.isMine) {
                cls += isHit ? "cell-mine-hit cell-revealed" : "cell-revealed";
                content = <span className="text-[13px]">💣</span>;
              } else if (cell.flagged && !cell.isMine) {
                // wrong flag
                cls += "cell-revealed bg-red-200";
                content = <span>❌</span>;
              } else {
                cls += "cell-revealed";
                if (cell.adjacent > 0) {
                  content = <span className={`c${cell.adjacent}`}>{cell.adjacent}</span>;
                }
              }
            }

            return (
              <div
                key={`${r}-${c}`}
                className={cls}
                onClick={() => {
                  if (cell.flagged || cell.revealed) {
                    // chord on revealed number
                    if (cell.revealed) onChord(r, c);
                    return;
                  }
                  onReveal(r, c);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onFlag(r, c);
                }}
                onMouseDown={(e) => {
                  // middle click chord
                  if (e.button === 1) {
                    e.preventDefault();
                    onChord(r, c);
                  }
                }}
              >
                {content}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
