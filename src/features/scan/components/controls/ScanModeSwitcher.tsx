"use client";

import { cn } from "@/lib/utils";
import type { ScanMode } from "../../types";

interface ScanModeSwitcherProps {
  mode: ScanMode;
  onSelectMode: (mode: ScanMode) => void;
}

const MODES: readonly { id: ScanMode; label: string }[] = [
  { id: "photo", label: "Chụp món" },
  { id: "barcode", label: "Mã vạch" },
  { id: "preset", label: "Món quen" },
];

export function ScanModeSwitcher({
  mode,
  onSelectMode,
}: ScanModeSwitcherProps) {
  return (
    <div className="flex justify-center px-4">
      <div
        role="tablist"
        aria-label="Chế độ quét"
        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1 backdrop-blur-md"
      >
        {MODES.map((item) => {
          const isActive = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectMode(item.id)}
              className={cn(
                "min-h-[34px] rounded-full px-3.5 py-1.5 text-[12px] leading-4 whitespace-nowrap transition-colors",
                isActive
                  ? "bg-white font-semibold text-[#0F172A]"
                  : "font-medium text-white/80 hover:text-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
