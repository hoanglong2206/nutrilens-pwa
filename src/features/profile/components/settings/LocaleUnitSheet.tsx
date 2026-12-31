"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import { cn } from "@/lib/utils";
import type { UserPreferences } from "@/stores";

interface LocaleUnitSheetProps {
  isOpen: boolean;
  language: UserPreferences["language"];
  energyUnit: UserPreferences["energyUnit"];
  weightUnit: UserPreferences["weightUnit"];
  onClose: () => void;
  onSave: (patch: Pick<UserPreferences, "language" | "energyUnit" | "weightUnit">) => void;
}

export function LocaleUnitSheet({
  isOpen,
  language,
  energyUnit,
  weightUnit,
  onClose,
  onSave,
}: LocaleUnitSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="locale-unit-title"
    >
      <LocaleUnitSheetInner
        language={language}
        energyUnit={energyUnit}
        weightUnit={weightUnit}
        onClose={onClose}
        onSave={onSave}
      />
    </AnimatedBottomSheet>
  );
}

function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-[14px] leading-5 font-semibold text-[#0F172A]">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid min-w-[180px] grid-cols-2 gap-1 rounded-full border border-[#EAECEF] bg-[#F1F5F9] p-1"
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "min-h-[36px] rounded-full px-3 py-1.5 text-[12px] leading-4 whitespace-nowrap transition-all",
                active
                  ? "bg-white font-semibold text-[#006C49] shadow-xs"
                  : "font-medium text-[#64748B] hover:text-[#0F172A]",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LocaleUnitSheetInner({
  language,
  energyUnit,
  weightUnit,
  onClose,
  onSave,
}: Omit<LocaleUnitSheetProps, "isOpen">) {
  const [draftLang, setDraftLang] = useState(language);
  const [draftEnergy, setDraftEnergy] = useState(energyUnit);
  const [draftWeight, setDraftWeight] = useState(weightUnit);

  return (
    <>
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="size-4 text-[#006C49]"
              aria-hidden="true"
            />
            <h2
              id="locale-unit-title"
              className="text-[17px] leading-[22px] font-bold text-[#0F172A]"
            >
              Ngôn ngữ & Đơn vị
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col divide-y divide-[#EAECEF] rounded-[16px] border border-[#EAECEF] bg-white px-4 py-1">
          <PillGroup
            label="Ngôn ngữ"
            value={draftLang}
            onChange={setDraftLang}
            options={[
              { value: "vi", label: "Tiếng Việt" },
              { value: "en", label: "English" },
            ]}
          />
          <PillGroup
            label="Năng lượng"
            value={draftEnergy}
            onChange={setDraftEnergy}
            options={[
              { value: "kcal", label: "kcal" },
              { value: "kJ", label: "kJ" },
            ]}
          />
          <PillGroup
            label="Cân nặng"
            value={draftWeight}
            onChange={setDraftWeight}
            options={[
              { value: "kg", label: "kg" },
              { value: "lb", label: "lb" },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({
              language: draftLang,
              energyUnit: draftEnergy,
              weightUnit: draftWeight,
            })
          }
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
        >
          Lưu tùy chọn
        </button>
    </>
  );
}
