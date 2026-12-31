import type { Metadata } from "next";
import { Trends } from "@/features/trends";

export const metadata: Metadata = {
  title: "Xu hướng",
};

export default function TrendsPage() {
  return <Trends />;
}
