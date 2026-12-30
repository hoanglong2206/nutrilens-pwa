import type { ReactNode } from "react";
import { MobileShell } from "@/components/layout/MobileShell";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return <MobileShell mainClassName="px-0 pt-0">{children}</MobileShell>;
}
