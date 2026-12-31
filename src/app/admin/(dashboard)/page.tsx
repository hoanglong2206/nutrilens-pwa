import type { Metadata } from "next";
import { AdminOverview } from "@/features/admin";

export const metadata: Metadata = {
  title: "Tổng quan & Hệ thống — NutriLens Admin",
};

export default function AdminOverviewPage() {
  return <AdminOverview />;
}
