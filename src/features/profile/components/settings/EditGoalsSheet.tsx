"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { LoadingButton } from "@/components/loading";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import {
  calculateNutritionPlan,
  type ActivityLevel,
  type Gender,
  type GoalType,
} from "@/domain/tdee-calculator";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/stores";
import type { ProfileEditFormInput } from "../../types";

const GOAL_OPTIONS: readonly { value: GoalType; label: string }[] = [
  { value: "lose", label: "Giảm mỡ" },
  { value: "maintain", label: "Giữ dáng" },
  { value: "gain", label: "Tăng cơ" },
];

const ACTIVITY_OPTIONS: readonly { value: ActivityLevel; label: string }[] = [
  { value: "sedentary", label: "Ít vận động" },
  { value: "light", label: "1-2 buổi/tuần" },
  { value: "moderate", label: "3-4 buổi/tuần" },
  { value: "active", label: "5-6 buổi/tuần" },
];

interface EditGoalsSheetProps {
  isOpen: boolean;
  profile: UserProfile;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (input: ProfileEditFormInput) => void;
}

export function EditGoalsSheet({
  isOpen,
  profile,
  isSaving,
  onClose,
  onSave,
}: EditGoalsSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="edit-profile-goals-title"
      panelClassName="max-h-[90dvh]"
    >
      <EditGoalsSheetInner
        profile={profile}
        isSaving={isSaving}
        onClose={onClose}
        onSave={onSave}
      />
    </AnimatedBottomSheet>
  );
}

function EditGoalsSheetInner({
  profile,
  isSaving,
  onClose,
  onSave,
}: Omit<EditGoalsSheetProps, "isOpen">) {
  const [displayName, setDisplayName] = useState(
    profile.displayName?.trim() || "Hoàng Long",
  );
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [goal, setGoal] = useState<GoalType>(profile.goal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel,
  );

  const parsedWeight = Number.parseFloat(weightKg.replace(",", "."));
  const safeWeight = Number.isFinite(parsedWeight)
    ? Math.min(180, Math.max(35, parsedWeight))
    : profile.weightKg;
  const safeAge = Math.min(90, Math.max(15, age || 27));
  const safeHeight = Math.min(220, Math.max(120, heightCm || 175));

  const preview = calculateNutritionPlan({
    gender,
    age: safeAge,
    heightCm: safeHeight,
    weightKg: safeWeight,
    goal,
    activityLevel,
  });

  const handleSubmit = () => {
    onSave({
      displayName,
      gender,
      age: safeAge,
      heightCm: safeHeight,
      weightKg: safeWeight,
      goal,
      activityLevel,
    });
  };

  return (
    <>
        <div className="flex items-center justify-between pb-3">
          <div>
            <h2
              id="edit-profile-goals-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              Chỉnh sửa hồ sơ & mục tiêu
            </h2>
            <p className="text-[12px] leading-4 text-[#64748B] tabular-nums">
              Dự tính mới:{" "}
              <strong className="font-semibold text-[#006C49]">
                {preview.targetCalories.toLocaleString("en-US")} kcal
              </strong>{" "}
              · Đạm {preview.macros.protein}g · Tinh bột {preview.macros.carbs}g
              · Chất béo {preview.macros.fat}g
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] transition-colors hover:bg-[#E2E8F0] hover:text-[#0F172A]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <label htmlFor="profile-name-input" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-[#0F172A]">
              Tên hiển thị
            </span>
            <input
              id="profile-name-input"
              name="displayName"
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] focus:border-[#10B981] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "male", label: "Nam" },
                { value: "female", label: "Nữ" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={gender === item.value}
                onClick={() => setGender(item.value)}
                className={cn(
                  "min-h-[42px] rounded-[12px] border text-[13px] font-semibold transition-colors",
                  gender === item.value
                    ? "border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                    : "border-[#EAECEF] bg-[#F7F8FA] text-[#64748B]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label htmlFor="profile-age-input" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Tuổi
              </span>
              <input
                id="profile-age-input"
                name="age"
                type="number"
                inputMode="numeric"
                value={age}
                onChange={(event) =>
                  setAge(Number.parseInt(event.target.value, 10) || 0)
                }
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>

            <label
              htmlFor="profile-height-input"
              className="flex flex-col gap-1"
            >
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Cao (cm)
              </span>
              <input
                id="profile-height-input"
                name="heightCm"
                type="number"
                inputMode="numeric"
                value={heightCm}
                onChange={(event) =>
                  setHeightCm(Number.parseInt(event.target.value, 10) || 0)
                }
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>

            <label
              htmlFor="profile-weight-input"
              className="flex flex-col gap-1"
            >
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Nặng (kg)
              </span>
              <input
                id="profile-weight-input"
                name="weightKg"
                type="text"
                inputMode="decimal"
                value={weightKg}
                onChange={(event) => {
                  const v = event.target.value.replace(",", ".");
                  if (/^\d*\.?\d*$/.test(v)) setWeightKg(v);
                }}
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-col gap-3">
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-[12px] font-semibold text-[#0F172A]">
                Mục tiêu
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {GOAL_OPTIONS.map((option) => {
                  const isActive = goal === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setGoal(option.value)}
                      className={cn(
                        "min-h-[42px] rounded-full border px-2 py-2 text-[12px] leading-4 whitespace-nowrap transition-colors active:scale-[0.98]",
                        isActive
                          ? "border-[#10B981] bg-[#ECFDF5] font-semibold text-[#006C49]"
                          : "border-[#EAECEF] bg-[#F7F8FA] font-medium text-[#64748B] hover:text-[#0F172A]",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-[12px] font-semibold text-[#0F172A]">
                Tần suất tập
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {ACTIVITY_OPTIONS.map((option) => {
                  const isActive = activityLevel === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActivityLevel(option.value)}
                      className={cn(
                        "min-h-[42px] rounded-full border px-3 py-2 text-[12px] leading-4 whitespace-nowrap transition-colors active:scale-[0.98]",
                        isActive
                          ? "border-[#10B981] bg-[#ECFDF5] font-semibold text-[#006C49]"
                          : "border-[#EAECEF] bg-[#F7F8FA] font-medium text-[#64748B] hover:text-[#0F172A]",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <LoadingButton
            type="button"
            loading={isSaving}
            loadingText="Đang cập nhật..."
            onClick={handleSubmit}
            className="mt-2 min-h-[48px] w-full rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white hover:bg-[#006C49] active:scale-[0.98]"
          >
            Lưu & Cập nhật lộ trình
          </LoadingButton>
        </div>
    </>
  );
}
