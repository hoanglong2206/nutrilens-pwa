import type { Metadata } from "next";
import { AdminUsers } from "@/features/admin";

export const metadata: Metadata = {
  title: "Người dùng & Hạn mức — NutriLens Admin",
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
