import type { Metadata } from "next";
import { AdminCatalog } from "@/features/admin";

export const metadata: Metadata = {
  title: "Từ điển & Hiệu chỉnh — NutriLens Admin",
};

export default function AdminCatalogPage() {
  return <AdminCatalog />;
}
