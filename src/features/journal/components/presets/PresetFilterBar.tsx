"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PresetFilterKey } from "../../types";

interface PresetFilterBarProps {
  search: string;
  activeFilter: PresetFilterKey;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: PresetFilterKey) => void;
}

const PRESET_FILTERS: ReadonlyArray<{ key: PresetFilterKey; label: string }> = [
  { key: "all", label: "Tất cả" },
  { key: "frequent", label: "Hay ăn nhất" },
  { key: "breakfast", label: "Bữa sáng" },
  { key: "local", label: "Quán quen" },
];

export function PresetFilterBar({
  search,
  activeFilter,
  onSearchChange,
  onFilterChange,
}: PresetFilterBarProps) {
  return (
    <section
      aria-label="Tìm kiếm và lọc món quen"
      className="flex flex-col gap-2.5"
    >
      <div className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3 shadow-card focus-within:border-[#10B981]">
        <Search
          className="size-[18px] shrink-0 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          id="journal-preset-search"
          name="presetSearch"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm tên món hoặc tên quán..."
          aria-label="Tìm tên món hoặc tên quán"
          className="w-full border-0 bg-transparent py-2 text-base leading-5 text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
        />
      </div>

      <div
        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar"
        role="tablist"
        aria-label="Bộ lọc món quen"
      >
        {PRESET_FILTERS.map((option) => {
          const isSelected = activeFilter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onFilterChange(option.key)}
              className={cn(
                "min-h-[36px] shrink-0 rounded-[12px] px-3 py-1.5 text-[12px] leading-4 font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none",
                isSelected
                  ? "border border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                  : "border border-[#EAECEF] bg-white text-[#0F172A] hover:bg-[#F1F5F9]",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <p className="text-[12px] leading-4 font-medium text-[#64748B]">
        Chạm + để ghi ngay vào Hôm nay • 0 lượt AI
      </p>
    </section>
  );
}
