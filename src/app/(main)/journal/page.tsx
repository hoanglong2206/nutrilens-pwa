import type { Metadata } from "next";
import { Suspense } from "react";
import { Journal, type JournalTabMode } from "@/features/journal";

export const metadata: Metadata = {
  title: "Nhật ký",
};

interface JournalPageProps {
  searchParams: Promise<{ tab?: string }>;
}

async function JournalRouteContent({ searchParams }: JournalPageProps) {
  const { tab } = await searchParams;
  const initialTab: JournalTabMode = tab === "presets" ? "presets" : "history";
  return <Journal initialTab={initialTab} />;
}

export default function JournalPage({ searchParams }: JournalPageProps) {
  return (
    <Suspense fallback={<div className="flex-1 bg-[#F7F8FA]" />}>
      <JournalRouteContent searchParams={searchParams} />
    </Suspense>
  );
}
