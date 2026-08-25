# 踩地雷 — Windows 95 復古版

Vercel 可直接部署的 Next.js 踩地雷，Windows 復古灰視覺 + 計時 + 本地最佳 + 全球 Top 20 排行榜。

> 專案目前位於 `C:\minesweeper`（短路徑避免 Windows 260 字元限制）。原始 `D:\opencode_projects\minesweeper` 僅為鏡像，若要在 D: 開發請搬到短路徑或啟用長路徑支援。

## 功能
- 三難度：初級 9×9/10、中級 16×16/40、高級 16×30/99
- 首點保護（3×3 無雷）、遞迴揭開、旗標、chord 展開
- 數位計時器（首點才開始）、剩餘雷計數、笑臉重置
- 本地最佳紀錄 `localStorage` + 勝利彈窗提交暱稱（允許 Anonymous）
- 排行榜 Top 20：`GET/POST /api/leaderboard?difficulty=easy|medium|hard`，本地無 KV 時為記憶體（重啟清空），Vercel 綁定 KV 後永久

## 開發
```bash
npm run dev      # http://localhost:3000
npm run build    # 驗證
npm start
```

## 部署到 Vercel（新 Project）
1. GitHub 建空 Repo，推送：
   ```bash
   cd C:\minesweeper
   git init
   git add .
   git commit -m "feat: minesweeper retro"
   git remote add origin https://github.com/<you>/minesweeper.git
   git push -u origin main
   ```
2. Vercel → Add New Project → Import → Framework: Next.js
3. （可選）排行榜永久化：Vercel Marketplace → 搜 `Upstash Redis` → Create & Connect → 自動注入 `KV_REST_API_URL` / `KV_REST_API_TOKEN` / `REDIS_URL`。本專案已相容 `@vercel/kv`（新專案建議改 `@upstash/redis`，API 相同）。
4. Deploy。未綁 KV 也能玩，只是重啟後排行榜清空。

## 結構
```
src/app/page.tsx              # 主遊戲頁（client）
src/components/Board.tsx      # 格子
src/components/Header.tsx     # 計數/計時/笑臉
src/components/Leaderboard.tsx
src/lib/game.ts               # 純函數：布雷/揭開/勝負
src/lib/storage.ts            # localStorage 最佳
src/lib/kv.ts                 # Vercel KV + 記憶體 fallback
src/app/api/leaderboard/route.ts
src/app/globals.css           # Win95 調色 #c0c0c0
```

## 注意
- `@vercel/kv@3` 已標 deprecated，新 KV 會導向 Upstash，如需消除警告可改 `npm i @upstash/redis` 並把 `src/lib/kv.ts` 的 import 改為 `@upstash/redis`。
- Windows 長路徑：若堅持放在 `D:\opencode_projects\...`，請將資料夾搬到如 `D:\m` 或 `C:\minesweeper` 再 `npm install`，否則 `next` 套件解壓會超過 260 字元。
