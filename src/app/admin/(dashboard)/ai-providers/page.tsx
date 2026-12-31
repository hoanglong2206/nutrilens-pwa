import type { Metadata } from "next";
import { AdminAiProviders } from "@/features/admin";

export const metadata: Metadata = {
  title: "AI Providers & Models — NutriLens Admin",
};

export default function AdminAiProvidersPage() {
  return <AdminAiProviders />;
}
