import type { Metadata } from "next";
import { AdminLogin } from "@/features/admin";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị — NutriLens Admin",
};

export default function AdminLoginPage() {
  return <AdminLogin />;
}
