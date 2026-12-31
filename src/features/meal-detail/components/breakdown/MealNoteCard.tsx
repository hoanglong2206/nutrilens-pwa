"use client";

import { PenLine } from "lucide-react";

interface MealNoteCardProps {
  note: string;
  onChangeNote: (value: string) => void;
}

export function MealNoteCard({ note, onChangeNote }: MealNoteCardProps) {
  return (
    <section
      aria-labelledby="meal-note-heading"
      className="flex flex-col gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-3.5"
    >
      <label
        htmlFor="meal-detail-note-input"
        className="flex items-center gap-1.5 text-[13px] leading-4 font-semibold text-[#0F172A]"
      >
        <PenLine
          className="size-3.5 shrink-0 text-[#10B981]"
          strokeWidth={2.2}
          aria-hidden="true"
        />
        <span id="meal-note-heading">Ghi chú bữa ăn</span>
      </label>

      <input
        id="meal-detail-note-input"
        name="mealNote"
        type="text"
        maxLength={500}
        value={note}
        onChange={(event) => onChangeNote(event.target.value)}
        placeholder="VD: ít cơm, không mỡ hành..."
        className="min-h-[42px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#10B981] focus:bg-white focus:outline-none"
      />
    </section>
  );
}
