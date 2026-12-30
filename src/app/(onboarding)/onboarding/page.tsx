import type { Metadata } from "next";
import { Onboarding } from "@/features/onboarding";

export const metadata: Metadata = {
  title: "Thiết lập lộ trình",
  description:
    "Thiết lập mục tiêu dinh dưỡng cá nhân hóa trong 30 giây cùng NutriLens AI.",
};

export default function OnboardingPage() {
  return <Onboarding />;
}
