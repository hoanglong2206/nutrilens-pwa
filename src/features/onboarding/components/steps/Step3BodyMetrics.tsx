"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Gender } from "@/domain/tdee-calculator";
import { cn } from "@/lib/utils";

interface Step3BodyMetricsProps {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  validationError: string | null;
  onChangeGender: (gender: Gender) => void;
  onChangeAge: (age: number) => void;
  onChangeHeightCm: (heightCm: number) => void;
  onChangeWeightKg: (weightKg: number) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function Step3BodyMetrics({
  gender,
  age,
  heightCm,
  weightKg,
  validationError,
  onChangeGender,
  onChangeAge,
  onChangeHeightCm,
  onChangeWeightKg,
}: Step3BodyMetricsProps) {
  const [weightDraft, setWeightDraft] = useState<string | null>(null);

  const displayWeight = weightDraft ?? String(weightKg);

  const handleWeightInputChange = (raw: string) => {
    const normalized = raw.replace(",", ".");
    if (!/^\d*\.?\d*$/.test(normalized)) return;

    setWeightDraft(normalized);
    const parsed = Number.parseFloat(normalized);
    if (Number.isFinite(parsed)) {
      onChangeWeightKg(parsed);
    }
  };

  const commitWeightBlur = () => {
    const parsed = Number.parseFloat(displayWeight);
    const safe = Number.isFinite(parsed)
      ? Math.round(clamp(parsed, 35, 180) * 10) / 10
      : 63;
    onChangeWeightKg(safe);
    setWeightDraft(null);
  };

  return (
    <div className="flex flex-1 flex-col gap-4 pb-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A]">
          Chỉ số cơ thể hiện tại
        </h1>
        <p className="text-[14px] leading-5 text-[#64748B]">
          Dùng để tính chính xác tốc độ trao đổi chất (BMR) của riêng bạn.
        </p>
      </div>

      {/* Giới tính Segmented Toggle */}
      <article className="flex flex-col gap-2.5 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <span className="text-[14px] leading-[18px] font-semibold text-[#0F172A]">
          Giới tính
        </span>
        <div
          role="radiogroup"
          aria-label="Giới tính"
          className="grid grid-cols-2 gap-1 rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] p-1"
        >
          {(
            [
              { value: "male", label: "Nam" },
              { value: "female", label: "Nữ" },
            ] as const
          ).map((item) => {
            const isActive = gender === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => onChangeGender(item.value)}
                className={cn(
                  "min-h-[44px] rounded-[8px] px-3 py-2 text-[14px] leading-[18px] transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none",
                  isActive
                    ? "bg-white font-semibold text-[#0F172A] shadow-xs"
                    : "font-medium text-[#64748B] hover:text-[#0F172A]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </article>

      {/* Tuổi */}
      <article className="flex items-center justify-between gap-2 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex min-w-0 flex-col">
          <label
            htmlFor="onboarding-age"
            className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]"
          >
            Tuổi
          </label>
          <span className="text-[12px] leading-[14px] font-medium text-[#64748B]">
            Đơn vị tuổi
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Giảm tuổi"
            onClick={() => onChangeAge(clamp(age - 1, 15, 90))}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Minus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
          <input
            id="onboarding-age"
            type="number"
            inputMode="numeric"
            min={15}
            max={90}
            value={age}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10);
              onChangeAge(Number.isFinite(parsed) ? parsed : 15);
            }}
            onBlur={() => onChangeAge(clamp(Math.round(age), 15, 90))}
            className="min-h-[44px] w-[88px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 py-2 text-center text-[20px] leading-6 font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Tăng tuổi"
            onClick={() => onChangeAge(clamp(age + 1, 15, 90))}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </article>

      {/* Chiều cao (cm) */}
      <article className="flex items-center justify-between gap-2 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex min-w-0 flex-col">
          <label
            htmlFor="onboarding-height"
            className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]"
          >
            Chiều cao
          </label>
          <span className="text-[12px] leading-[14px] font-medium text-[#64748B]">
            Đơn vị cm
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Giảm chiều cao"
            onClick={() => onChangeHeightCm(clamp(heightCm - 1, 120, 220))}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Minus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
          <input
            id="onboarding-height"
            type="number"
            inputMode="numeric"
            min={120}
            max={220}
            value={heightCm}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10);
              onChangeHeightCm(Number.isFinite(parsed) ? parsed : 120);
            }}
            onBlur={() =>
              onChangeHeightCm(clamp(Math.round(heightCm), 120, 220))
            }
            className="min-h-[44px] w-[88px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 py-2 text-center text-[20px] leading-6 font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Tăng chiều cao"
            onClick={() => onChangeHeightCm(clamp(heightCm + 1, 120, 220))}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </article>

      {/* Cân nặng (kg, hỗ trợ thập phân) */}
      <article className="flex items-center justify-between gap-2 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex min-w-0 flex-col">
          <label
            htmlFor="onboarding-weight"
            className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]"
          >
            Cân nặng
          </label>
          <span className="text-[12px] leading-[14px] font-medium text-[#64748B]">
            Đơn vị kg
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Giảm cân nặng"
            onClick={() => {
              setWeightDraft(null);
              onChangeWeightKg(
                Math.round(clamp(weightKg - 0.5, 35, 180) * 10) / 10,
              );
            }}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Minus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
          <input
            id="onboarding-weight"
            type="text"
            inputMode="decimal"
            value={displayWeight}
            onChange={(event) => handleWeightInputChange(event.target.value)}
            onBlur={commitWeightBlur}
            className="min-h-[44px] w-[88px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 py-2 text-center text-[20px] leading-6 font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 focus:outline-none"
          />
          <button
            type="button"
            aria-label="Tăng cân nặng"
            onClick={() => {
              setWeightDraft(null);
              onChangeWeightKg(
                Math.round(clamp(weightKg + 0.5, 35, 180) * 10) / 10,
              );
            }}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
          >
            <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </article>

      {validationError ? (
        <p
          role="alert"
          className="rounded-[12px] border border-[#F43F5E]/40 bg-[#FFECEC] px-3 py-2 text-[13px] font-medium text-[#40000D]"
        >
          {validationError}
        </p>
      ) : null}
    </div>
  );
}
