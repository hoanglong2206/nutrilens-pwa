import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { AdminOverviewSkeleton } from "@/components/loading";
import { ADMIN_ROUTES } from "@/constant/routes";
import { AdminShell } from "@/features/admin";
import { isAdminAuthenticated } from "@/server/infrastructure/security/admin-auth";

async function AdminAuthGate({ children }: { children: ReactNode }) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect(ADMIN_ROUTES.LOGIN);
  }
  return <AdminShell>{children}</AdminShell>;
}

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
