import type { Metadata } from "next";
import { Journal } from "@/features/journal";

export const metadata: Metadata = {
  title: "Nhật ký",
};

export default function JournalPage() {
  return <Journal />;
}
