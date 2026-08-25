export type Difficulty = "easy" | "medium" | "hard";
export type GameStatus = "ready" | "playing" | "won" | "lost";

export type Cell = {
  isMine: boolean;
  adjacent: number;
  revealed: boolean;
  flagged: boolean;
  question?: boolean;
};

export type Board = Cell[][];

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { rows: number; cols: number; mines: number; label: string }
> = {
  easy: { rows: 9, cols: 9, mines: 10, label: "初級 (9×9 / 10)" },
  medium: { rows: 16, cols: 16, mines: 40, label: "中級 (16×16 / 40)" },
  hard: { rows: 16, cols: 30, mines: 99, label: "高級 (16×30 / 99)" },
};

export function createEmptyBoard(rows: number, cols: number): Board {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      isMine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    }))
  );
}

export function placeMines(
  board: Board,
  mines: number,
  safeR: number,
  safeC: number
): Board {
  const rows = board.length;
  const cols = board[0].length;
  const next = board.map((row) => row.map((c) => ({ ...c })));
  let placed = 0;
  const safeSet = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = safeR + dr;
      const c = safeC + dc;
      if (r >= 0 && r < rows && c >= 0 && c < cols) safeSet.add(`${r},${c}`);
    }
  }
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (safeSet.has(`${r},${c}`)) continue;
    if (next[r][c].isMine) continue;
    next[r][c].isMine = true;
    placed++;
  }
  // compute adjacent
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      let cnt = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].isMine)
            cnt++;
        }
      }
      next[r][c].adjacent = cnt;
    }
  }
  return next;
}

export function revealCell(board: Board, r: number, c: number): Board {
  const rows = board.length;
  const cols = board[0].length;
  if (r < 0 || r >= rows || c < 0 || c >= cols) return board;
  const cell = board[r][c];
  if (cell.revealed || cell.flagged) return board;
  const next = board.map((row) => row.map((x) => ({ ...x })));
  const queue: [number, number][] = [[r, c]];
  const visited = new Set<string>();
  while (queue.length) {
    const [cr, cc] = queue.shift()!;
    const key = `${cr},${cc}`;
    if (visited.has(key)) continue;
    visited.add(key);
    const cur = next[cr][cc];
    if (cur.flagged || cur.revealed) continue;
    cur.revealed = true;
    if (cur.isMine) continue;
    if (cur.adjacent === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const nb = next[nr][nc];
            if (!nb.revealed && !nb.flagged) queue.push([nr, nc]);
          }
        }
      }
    }
  }
  return next;
}

export function toggleFlag(board: Board, r: number, c: number): Board {
  const next = board.map((row) => row.map((x) => ({ ...x })));
  const cell = next[r][c];
  if (cell.revealed) return board;
  cell.flagged = !cell.flagged;
  return next;
}

export function chordReveal(board: Board, r: number, c: number): Board {
  const cell = board[r][c];
  if (!cell.revealed || cell.adjacent === 0) return board;
  const rows = board.length;
  const cols = board[0].length;
  let flagCount = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].flagged) flagCount++;
    }
  }
  if (flagCount !== cell.adjacent) return board;
  let next = board;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        if (!next[nr][nc].flagged && !next[nr][nc].revealed) {
          next = revealCell(next, nr, nc);
        }
      }
    }
  }
  return next;
}

export function checkWon(board: Board): boolean {
  for (const row of board) {
    for (const c of row) {
      if (!c.isMine && !c.revealed) return false;
    }
  }
  return true;
}

export function countFlags(board: Board): number {
  let n = 0;
  for (const row of board) for (const c of row) if (c.flagged) n++;
  return n;
}

export function revealAllMines(board: Board, hitR?: number, hitC?: number): Board {
  return board.map((row, r) =>
    row.map((c, col) => {
      if (c.isMine) {
        // hit stays revealed; others revealed on loss
        return { ...c, revealed: true, flagged: false };
      }
      // wrong flags
      if (c.flagged && !c.isMine) return { ...c, revealed: true };
      return c;
    })
  );
}
