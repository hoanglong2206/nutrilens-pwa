"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import { cn } from "@/lib/utils";
import type { MealReminderPreferences } from "@/stores";

interface MealReminderSheetProps {
  isOpen: boolean;
  value: MealReminderPreferences;
  onClose: () => void;
  onSave: (next: MealReminderPreferences) => void;
}

export function MealReminderSheet({
  isOpen,
  value,
  onClose,
  onSave,
}: MealReminderSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="meal-reminder-title"
    >
      <MealReminderSheetInner value={value} onClose={onClose} onSave={onSave} />
    </AnimatedBottomSheet>
  );
}

function ToggleSwitch({
  checked,
  label,
  disabled,
  onToggle,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "bg-[#10B981]" : "bg-[#E2E8F0]",
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block size-6 rounded-full bg-white shadow-sm transition-transform duration-200",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

function MealReminderSheetInner({
  value,
  onClose,
  onSave,
}: Omit<MealReminderSheetProps, "isOpen">) {
  const [draft, setDraft] = useState<MealReminderPreferences>(value);

  const rows: Array<{
    key: "breakfast" | "lunch" | "dinner";
    label: string;
    enabled: boolean;
    time: string;
    toggle: () => void;
    changeTime: (time: string) => void;
  }> = [
    {
      key: "breakfast",
      label: "Bữa sáng",
      enabled: draft.breakfastEnabled,
      time: draft.breakfastTime,
      toggle: () =>
        setDraft((prev) => ({
          ...prev,
          breakfastEnabled: !prev.breakfastEnabled,
        })),
      changeTime: (breakfastTime) =>
        setDraft((prev) => ({ ...prev, breakfastTime })),
    },
    {
      key: "lunch",
      label: "Bữa trưa",
      enabled: draft.lunchEnabled,
      time: draft.lunchTime,
      toggle: () =>
        setDraft((prev) => ({ ...prev, lunchEnabled: !prev.lunchEnabled })),
      changeTime: (lunchTime) => setDraft((prev) => ({ ...prev, lunchTime })),
    },
    {
      key: "dinner",
      label: "Bữa tối",
      enabled: draft.dinnerEnabled,
      time: draft.dinnerTime,
      toggle: () =>
        setDraft((prev) => ({ ...prev, dinnerEnabled: !prev.dinnerEnabled })),
      changeTime: (dinnerTime) => setDraft((prev) => ({ ...prev, dinnerTime })),
    },
  ];

  return (
    <>
        <div className="flex items-center justify-between gap-2 pb-4">
          <h2
            id="meal-reminder-title"
            className="text-[17px] leading-[22px] font-bold text-[#0F172A]"
          >
            Nhắc ghi bữa ăn
          </h2>
          <div className="flex items-center gap-2">
            <ToggleSwitch
              checked={draft.enabled}
              label="Bật nhắc ghi bữa ăn"
              onToggle={() =>
                setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className={cn(
            "flex flex-col divide-y divide-[#EAECEF] overflow-hidden rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] transition-opacity",
            !draft.enabled && "opacity-55",
          )}
        >
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="min-w-[68px] text-[14px] leading-5 font-semibold text-[#0F172A]">
                  {row.label}
                </span>
                <label htmlFor={`reminder-time-${row.key}`} className="sr-only">
                  Giờ nhắc {row.label}
                </label>
                <input
                  id={`reminder-time-${row.key}`}
                  name={`reminderTime-${row.key}`}
                  type="time"
                  disabled={!draft.enabled || !row.enabled}
                  value={row.time}
                  onChange={(event) => row.changeTime(event.target.value)}
                  className="min-h-[38px] rounded-[10px] border border-[#EAECEF] bg-white px-2.5 text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none disabled:opacity-50"
                />
              </div>

              <ToggleSwitch
                checked={row.enabled}
                label={`Nhắc ${row.label}`}
                disabled={!draft.enabled}
                onToggle={row.toggle}
              />
            </div>
          ))}
        </div>

        <p className="mt-3 text-[12px] leading-4 text-[#64748B]">
          Khung giờ được lưu vào cài đặt cá nhân trên thiết bị. Bạn cần bật thông báo Safari/iOS để nhận lời nhắc đúng giờ.
        </p>

        <button
          type="button"
          onClick={() => onSave(draft)}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
        >
          Lưu cài đặt
        </button>
    </>
  );
}
