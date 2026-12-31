import type { Metadata } from "next";
import { Suspense } from "react";
import { MealDetailSkeleton } from "@/components/loading";
import { MealDetail } from "@/features/meal-detail";

export const metadata: Metadata = {
  title: "Chi tiết bữa ăn — NutriLens AI",
};

interface MealDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ manual?: string }>;
}

async function MealDetailRouteContent({
  params,
  searchParams,
}: MealDetailPageProps) {
  const [{ id }, { manual }] = await Promise.all([params, searchParams]);
  return <MealDetail mealId={id} isManualEntry={manual === "true"} />;
}

export default function MealDetailPage({
  params,
  searchParams,
}: MealDetailPageProps) {
  return (
    <Suspense fallback={<MealDetailSkeleton />}>
      <MealDetailRouteContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
