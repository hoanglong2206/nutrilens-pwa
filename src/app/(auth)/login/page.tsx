import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth";

export const metadata: Metadata = {
  title: "Đăng nhập — NutriLens AI",
};

export default function LoginPage() {
  const isSingleUser =
    process.env.SINGLE_USER_MODE?.trim().toLowerCase() === "true" ||
    process.env.NODE_ENV !== "production";

  return <LoginScreen isSingleUserMode={isSingleUser} />;
}
