import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UiKitShowcase } from "./ui-kit-showcase";

export const metadata: Metadata = {
  title: "UI Kit",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevUiKitPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <UiKitShowcase />;
}
