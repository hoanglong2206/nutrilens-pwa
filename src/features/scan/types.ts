import type { MealIngredientItem } from "@/domain/nutrition";
import type { MealSlot } from "@/stores";

export type ScanMode = "photo" | "barcode" | "preset";

export const SCAN_CONTEXT_TAGS = [
  "Ăn ngoài quán",
  "Ít cơm",
  "Nhiều dầu / Chiên",
  "Có nước sốt",
] as const;

export type ScanContextTag = (typeof SCAN_CONTEXT_TAGS)[number];

export interface ScanHiddenItemDraft extends MealIngredientItem {
  isHiddenFat: true;
  selected: boolean;
}

export interface ScanDraftResult {
  title: string;
  mealSlot: MealSlot;
  confidence: number;
  imageUrl: string;
  contextTags: string[];
  note: string;
  visualReasoning?: string;
  items: MealIngredientItem[];
  hiddenItems: ScanHiddenItemDraft[];
  createdAt: string;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
  compressionRatio: number;
}

export type ScanErrorKind = "offline" | "timeout" | "quota" | "unknown";

export interface ScanErrorState {
  kind: ScanErrorKind;
  message: string;
}
