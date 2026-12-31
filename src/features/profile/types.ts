import type {
  ActivityLevel,
  Gender,
  GoalType,
} from "@/domain/tdee-calculator";

export type ExportFormat = "json" | "csv";

export interface ProfileEditFormInput {
  displayName: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: GoalType;
  activityLevel: ActivityLevel;
}

export interface MacroSplitRatio {
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}
