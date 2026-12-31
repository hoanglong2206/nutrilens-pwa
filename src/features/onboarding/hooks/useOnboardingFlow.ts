"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { QUERY_KEYS } from "@/constant/query-keys";
import { APP_ROUTES } from "@/constant/routes";
import type { NutritionMacros } from "@/domain/nutrition";
import { calculateNutritionPlan } from "@/domain/tdee-calculator";
import { useAppStore, type UserProfile } from "@/stores";
import { onboardingService } from "../services/onboarding.service";
import type {
  CameraPermissionStatus,
  OnboardingFlowResult,
  OnboardingFormState,
  OnboardingStep,
} from "../types";

const TOTAL_STEPS = 6;

const DEFAULT_FORM: OnboardingFormState = {
  goal: "lose",
  gender: "male",
  age: 27,
  heightCm: 175,
  weightKg: 63,
  activityLevel: "active",
  eatingHabit: "eating_out",
};

function validateBodyMetrics(form: OnboardingFormState): string | null {
  if (!Number.isFinite(form.age) || form.age < 15 || form.age > 90) {
    return "Vui lòng nhập tuổi hợp lệ từ 15 đến 90.";
  }
  if (
    !Number.isFinite(form.heightCm) ||
    form.heightCm < 120 ||
    form.heightCm > 220
  ) {
    return "Vui lòng nhập chiều cao từ 120 cm đến 220 cm.";
  }
  if (
    !Number.isFinite(form.weightKg) ||
    form.weightKg < 35 ||
    form.weightKg > 180
  ) {
    return "Vui lòng nhập cân nặng từ 35 kg đến 180 kg.";
  }
  return null;
}

export function useOnboardingFlow(): OnboardingFlowResult {
  const router = useRouter();
  const queryClient = useQueryClient();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);

  const saveProfileMutation = useMutation({
    mutationFn: (profile: UserProfile) =>
      onboardingService.saveOnboardingProfile(profile),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.profile.all(),
      });
    },
    onError: () => {
      // Giữ profile cục bộ trong localStorage khi backend chưa kết nối DB
    },
  });

  const [step, setStep] = useState<OnboardingStep>(1);
  const [form, setForm] = useState<OnboardingFormState>(DEFAULT_FORM);
  const [customTarget, setCustomTarget] = useState<NutritionMacros | null>(null);
  const [isEditMacroOpen, setIsEditMacroOpen] = useState(false);
  const [isLoginNoticeOpen, setIsLoginNoticeOpen] = useState(false);
  const [cameraStatus, setCameraStatus] =
    useState<CameraPermissionStatus>("idle");
  const [validationError, setValidationError] = useState<string | null>(null);

  const calculatedPlan = useMemo(
    () =>
      calculateNutritionPlan({
        gender: form.gender,
        age: form.age,
        heightCm: form.heightCm,
        weightKg: form.weightKg,
        activityLevel: form.activityLevel,
        goal: form.goal,
      }),
    [
      form.gender,
      form.age,
      form.heightCm,
      form.weightKg,
      form.activityLevel,
      form.goal,
    ],
  );

  const activeTarget = customTarget ?? calculatedPlan.macros;

  const updateForm = <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K],
  ) => {
    setValidationError(null);
    if (
      key === "gender" ||
      key === "age" ||
      key === "heightCm" ||
      key === "weightKg" ||
      key === "activityLevel" ||
      key === "goal"
    ) {
      setCustomTarget(null);
    }
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const persistProfile = () => {
    const nextProfile: UserProfile = {
      gender: form.gender,
      age: Math.round(form.age),
      heightCm: Math.round(form.heightCm),
      weightKg: Math.round(form.weightKg * 10) / 10,
      goal: form.goal,
      activityLevel: form.activityLevel,
      eatingHabit: form.eatingHabit,
      dailyTarget: activeTarget,
      bmr: calculatedPlan.bmr,
      tdee: calculatedPlan.tdee,
      autoHiddenCalorie: form.eatingHabit !== "home",
      workoutDayBoost: form.activityLevel === "active",
      hasCompletedOnboarding: true,
    };
    completeOnboarding(nextProfile);
    saveProfileMutation.mutate(nextProfile);
  };

  const goNext = () => {
    if (step === 3) {
      const error = validateBodyMetrics(form);
      if (error) {
        setValidationError(error);
        return;
      }
    }

    if (step === 5) {
      persistProfile();
    }

    setStep((prev) => (prev < 6 ? ((prev + 1) as OnboardingStep) : prev));
  };

  const goBack = () => {
    setValidationError(null);
    setStep((prev) => (prev > 1 ? ((prev - 1) as OnboardingStep) : prev));
  };

  const applyCustomTarget = (target: NutritionMacros) => {
    setCustomTarget({
      calories: Math.max(1000, Math.round(target.calories)),
      protein: Math.max(20, Math.round(target.protein)),
      carbs: Math.max(20, Math.round(target.carbs)),
      fat: Math.max(15, Math.round(target.fat)),
    });
    setIsEditMacroOpen(false);
  };

  const resetToRecommendedTarget = () => {
    setCustomTarget(null);
    setIsEditMacroOpen(false);
  };

  const requestCameraPermission = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraStatus("unsupported");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      stream.getTracks().forEach((track) => track.stop());
      setCameraStatus("granted");
    } catch {
      setCameraStatus("denied");
    }
  };

  const finishToScan = () => {
    persistProfile();
    router.push(APP_ROUTES.SCAN);
  };

  const finishToHome = () => {
    persistProfile();
    router.push(APP_ROUTES.HOME);
  };

  const enterAsExistingUser = () => {
    setIsLoginNoticeOpen(false);
    router.push(APP_ROUTES.HOME);
  };

  return {
    step,
    totalSteps: TOTAL_STEPS,
    form,
    bmr: calculatedPlan.bmr,
    tdee: calculatedPlan.tdee,
    activeTarget,
    recommendedTarget: calculatedPlan.macros,
    isCustomTarget: customTarget !== null,
    isEditMacroOpen,
    isLoginNoticeOpen,
    cameraStatus,
    validationError,
    goNext,
    goBack,
    updateForm,
    openEditMacro: () => setIsEditMacroOpen(true),
    closeEditMacro: () => setIsEditMacroOpen(false),
    applyCustomTarget,
    resetToRecommendedTarget,
    openLoginNotice: () => router.push(APP_ROUTES.LOGIN),
    closeLoginNotice: () => setIsLoginNoticeOpen(false),
    enterAsExistingUser,
    requestCameraPermission,
    finishToScan,
    finishToHome,
  };
}
