import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "踩地雷 — Windows 復古版",
  description: "Vercel 上的 Windows 95 風格踩地雷，支援計時、本地最佳紀錄、全球排行榜 Top 20",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" className="h-full">
      <body className="min-h-full flex flex-col items-center py-6 px-3">{children}</body>
    </html>
  );
}
