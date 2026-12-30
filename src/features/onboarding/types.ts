import type { NutritionMacros } from "@/domain/nutrition";
import type {
  ActivityLevel,
  EatingHabit,
  Gender,
  GoalType,
} from "@/domain/tdee-calculator";

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6;

export interface OnboardingFormState {
  goal: GoalType;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  eatingHabit: EatingHabit;
}

export interface GoalOptionItem {
  value: GoalType;
  title: string;
  description: string;
}

export interface ActivityOptionItem {
  value: ActivityLevel;
  label: string;
  sublabel: string;
}

export interface EatingHabitOptionItem {
  value: EatingHabit;
  label: string;
}

export type CameraPermissionStatus = "idle" | "granted" | "denied" | "unsupported";

export interface OnboardingFlowResult {
  step: OnboardingStep;
  totalSteps: number;
  form: OnboardingFormState;
  bmr: number;
  tdee: number;
  activeTarget: NutritionMacros;
  recommendedTarget: NutritionMacros;
  isCustomTarget: boolean;
  isEditMacroOpen: boolean;
  isLoginNoticeOpen: boolean;
  cameraStatus: CameraPermissionStatus;
  validationError: string | null;
  goNext: () => void;
  goBack: () => void;
  updateForm: <K extends keyof OnboardingFormState>(
    key: K,
    value: OnboardingFormState[K],
  ) => void;
  openEditMacro: () => void;
  closeEditMacro: () => void;
  applyCustomTarget: (target: NutritionMacros) => void;
  resetToRecommendedTarget: () => void;
  openLoginNotice: () => void;
  closeLoginNotice: () => void;
  enterAsExistingUser: () => void;
  requestCameraPermission: () => Promise<void>;
  finishToScan: () => void;
  finishToHome: () => void;
}
