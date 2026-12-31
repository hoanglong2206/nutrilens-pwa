import type { Metadata } from "next";
import { AdminTokens } from "@/features/admin";

export const metadata: Metadata = {
  title: "Token & Nhật ký Quét AI — NutriLens Admin",
};

export default function AdminTokensPage() {
  return <AdminTokens />;
}
