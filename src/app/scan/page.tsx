import type { Metadata } from "next";
import { MealScanner } from "@/features/scan";

export const metadata: Metadata = {
  title: "Chụp bữa ăn — NutriLens AI",
};

export default function ScanPage() {
  return <MealScanner />;
}
