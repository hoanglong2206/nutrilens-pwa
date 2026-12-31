"use client";

import { Check, PenLine, Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { SCAN_CONTEXT_TAGS } from "../../types";

interface ContextTagBarProps {
  selectedTags: readonly string[];
  note: string;
  isNoteOpen: boolean;
  onToggleTag: (tag: string) => void;
  onChangeNote: (value: string) => void;
  onToggleNoteOpen: () => void;
}

export function ContextTagBar({
  selectedTags,
  note,
  isNoteOpen,
  onToggleTag,
  onChangeNote,
  onToggleNoteOpen,
}: ContextTagBarProps) {
  const trimmedNote = note.trim();
  const hasNote = trimmedNote.length > 0;
  const stripRef = useRef<HTMLDivElement | null>(null);
  const prevOpenRef = useRef(isNoteOpen);

  // Khi đóng ô nhập (bằng nút Lưu hoặc Enter) mà đang có ghi chú, tự cuộn về đầu hàng
  useEffect(() => {
    if (prevOpenRef.current && !isNoteOpen && hasNote) {
      requestAnimationFrame(() => {
        stripRef.current?.scrollTo({ left: 0, behavior: "smooth" });
      });
    }
    prevOpenRef.current = isNoteOpen;
  }, [hasNote, isNoteOpen]);

  return (
    <div className="flex flex-col gap-2">
      {isNoteOpen ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onToggleNoteOpen();
          }}
          className="px-4"
        >
          <label htmlFor="scan-context-note" className="sr-only">
            Ghi chú món ăn cho AI
          </label>
          <input
            id="scan-context-note"
            name="scanNote"
            type="text"
            autoFocus
            enterKeyHint="done"
            value={note}
            onChange={(event) => onChangeNote(event.target.value)}
            placeholder="VD: ít cơm, không mỡ hành..."
            className="h-11 w-full appearance-none rounded-[14px] border border-white/20 bg-white/10 px-3.5 text-base text-white placeholder:text-white/50 backdrop-blur-xl transition-colors focus:border-[#10B981] focus:bg-white/15 focus:outline-none [color-scheme:dark]"
          />
        </form>
      ) : null}

      <div className="relative">
        <div
          ref={stripRef}
          className="flex gap-2 overflow-x-auto px-4 pr-10 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Ngữ cảnh món ăn"
        >
          {/* Khi đã nhập ghi chú và đóng ô nhập, ghim chip sáng Emerald lên đầu hàng */}
          {!isNoteOpen && hasNote ? (
            <button
              type="button"
              onClick={onToggleNoteOpen}
              className="inline-flex min-h-[36px] max-w-[210px] shrink-0 items-center gap-1.5 rounded-full border border-[#10B981] bg-[#ECFDF5] px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#006C49] shadow-xs transition-colors active:scale-95"
            >
              <PenLine
                className="size-3.5 shrink-0 text-[#10B981]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span className="truncate">{trimmedNote}</span>
            </button>
          ) : null}

          {SCAN_CONTEXT_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleTag(tag)}
                className={cn(
                  "inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] leading-4 whitespace-nowrap backdrop-blur-md transition-colors active:scale-95",
                  isSelected
                    ? "border-[#10B981] bg-[#10B981] font-semibold text-white"
                    : "border-white/25 bg-black/50 font-medium text-white/95 hover:bg-black/65",
                )}
              >
                {isSelected ? (
                  <Check
                    className="size-3.5 shrink-0"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{tag}</span>
              </button>
            );
          })}

          {!hasNote ? (
            <button
              type="button"
              onClick={onToggleNoteOpen}
              aria-expanded={isNoteOpen}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-dashed border-white/40 bg-black/45 px-3 py-1.5 text-[12px] leading-4 font-medium whitespace-nowrap text-white/95 backdrop-blur-md transition-colors hover:bg-black/65 active:scale-95"
            >
              <Plus
                className="size-3.5 shrink-0"
                strokeWidth={2.3}
                aria-hidden="true"
              />
              <span>Ghi chú</span>
            </button>
          ) : null}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#020617] to-transparent"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
