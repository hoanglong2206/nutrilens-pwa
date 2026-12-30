import type { Metadata } from "next";
import { Dashboard } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Hôm nay",
};

export default function HomePage() {
  return <Dashboard />;
}
