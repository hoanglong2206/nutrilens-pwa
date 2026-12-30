"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HistoryFilterKey } from "../../types";

interface HistoryFilterBarProps {
  search: string;
  activeFilter: HistoryFilterKey;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: HistoryFilterKey) => void;
}

const FILTER_OPTIONS: ReadonlyArray<{ key: HistoryFilterKey; label: string }> = [
  { key: "all", label: "Tất cả" },
  { key: "eating-out", label: "Ăn ngoài" },
  { key: "high-protein", label: "Giàu đạm" },
  { key: "hidden-cal", label: "Có calo ẩn" },
];

export function HistoryFilterBar({
  search,
  activeFilter,
  onSearchChange,
  onFilterChange,
}: HistoryFilterBarProps) {
  return (
    <section
      aria-label="Tìm kiếm và lọc bữa ăn"
      className="flex flex-col gap-2.5"
    >
      <div className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3 shadow-card focus-within:border-[#10B981]">
        <Search
          className="size-[18px] shrink-0 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          id="journal-history-search"
          name="historySearch"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm món đã ăn..."
          aria-label="Tìm món đã ăn"
          className="w-full border-0 bg-transparent py-2 text-base leading-5 text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
        />
      </div>

      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        {FILTER_OPTIONS.map((option) => {
          const isSelected = activeFilter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onFilterChange(option.key)}
              className={cn(
                "min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-[12px] leading-4 font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none",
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
    </section>
  );
}
