"use client";

function DigitBox({ value, digits = 3 }: { value: number; digits?: number }) {
  const s = String(Math.max(0, Math.min(999, value))).padStart(digits, "0");
  return (
    <div className="digital px-1 py-0.5 text-[18px] leading-none border border-black flex gap-px">
      {s.split("").map((ch, i) => (
        <span key={i} className="w-[13px] text-center">
          {ch}
        </span>
      ))}
    </div>
  );
}

export function Header({
  minesLeft,
  time,
  status,
  onReset,
}: {
  minesLeft: number;
  time: number;
  status: string;
  onReset: () => void;
}) {
  const face = status === "won" ? "😎" : status === "lost" ? "😵" : "🙂";
  return (
    <div className="win-field-inset flex items-center justify-between px-2 py-1.5 mb-1.5 gap-2">
      <DigitBox value={minesLeft} />
      <button
        onClick={onReset}
        aria-label="重新開始"
        className="win-outset active:win-inset w-8 h-8 flex items-center justify-center text-[16px] shrink-0"
      >
        {face}
      </button>
      <DigitBox value={time} />
    </div>
  );
}
