"use client";

import { SearchX } from "lucide-react";
import { AppToast } from "@/components/layout/ToastViewport";
import { MealDetailSkeleton } from "@/components/loading";
import { DeleteMealDialog } from "./components/actions/DeleteMealDialog";
import { MealDetailFooter } from "./components/actions/MealDetailFooter";
import { AddIngredientSheet } from "./components/breakdown/AddIngredientSheet";
import { HiddenCalorieCard } from "./components/breakdown/HiddenCalorieCard";
import { IngredientList } from "./components/breakdown/IngredientList";
import { MacroSummaryStrip } from "./components/breakdown/MacroSummaryStrip";
import { MealNoteCard } from "./components/breakdown/MealNoteCard";
import { MealPhotoHeader } from "./components/header/MealPhotoHeader";
import {
  type MealDetailInitialState,
  useMealDetailEditor,
  useMealDetailSource,
} from "./hooks/useMealDetail";

interface MealDetailProps {
  mealId: string;
  isManualEntry?: boolean;
}

export function MealDetail({ mealId, isManualEntry = false }: MealDetailProps) {
  const { isNotFound, initialState, handleBack } = useMealDetailSource(
    mealId,
    isManualEntry,
  );

  if (isNotFound) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] items-center justify-center bg-[#F7F8FA] px-4">
        <article className="flex w-full flex-col items-center gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-6 text-center shadow-card">
          <div className="flex size-14 items-center justify-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] text-[#64748B]">
            <SearchX className="size-7" strokeWidth={1.9} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-[17px] leading-[22px] font-bold text-[#0F172A]">
              Không tìm thấy bữa ăn
            </h1>
            <p className="text-[14px] leading-5 text-[#64748B]">
              Bữa ăn này có thể đã được xóa hoặc không còn tồn tại trong nhật
              ký.
            </p>
          </div>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#10B981] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
          >
            Quay về Hôm nay
          </button>
        </article>
      </div>
    );
  }

  if (!initialState) {
    return <MealDetailSkeleton />;
  }

  return <MealDetailEditor key={initialState.key} initial={initialState} />;
}

function MealDetailEditor({ initial }: { initial: MealDetailInitialState }) {
  const editor = useMealDetailEditor(initial);

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F8FA]">
      <MealPhotoHeader
        mode={editor.mode}
        title={editor.title}
        mealSlot={editor.mealSlot}
        timeLabel={editor.timeLabel}
        imageUrl={editor.imageUrl}
        onBack={editor.handleBack}
        onChangeTitle={editor.setTitle}
        onChangeMealSlot={editor.setMealSlot}
        onOpenDelete={() => editor.setIsDeleteDialogOpen(true)}
      />

      <main className="relative z-10 -mt-5 flex flex-1 flex-col gap-5 rounded-t-[24px] bg-[#F7F8FA] px-4 pt-3 pb-28 shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
        <div
          className="mx-auto h-1 w-10 rounded-full bg-[#CBD5E1]"
          aria-hidden="true"
        />

        <MacroSummaryStrip
          totals={editor.totals}
          portionMultiplier={editor.portionMultiplier}
          onChangeMultiplier={editor.setPortionMultiplier}
        />

        <IngredientList
          mode={editor.mode}
          confidence={editor.confidence}
          ingredients={editor.ingredients}
          portionMultiplier={editor.portionMultiplier}
          onUpdateAmount={editor.updateIngredientAmount}
          onUpdateName={editor.updateIngredientName}
          onRemoveIngredient={editor.removeIngredient}
          onOpenAdd={() => editor.openAddSheet(false)}
        />

        <MealNoteCard note={editor.note} onChangeNote={editor.setNote} />

        <HiddenCalorieCard
          mode={editor.mode}
          hiddenItems={editor.hiddenItems}
          hiddenCaloriesTotal={editor.hiddenTotals.calories}
          portionMultiplier={editor.portionMultiplier}
          onToggleItem={editor.toggleHiddenItem}
          onOpenAddHidden={() => editor.openAddSheet(true)}
        />
      </main>

      {editor.toast ? (
        <AppToast
          variant="success"
          message={editor.toast.message}
          className="bottom-[calc(env(safe-area-inset-bottom,0px)+88px)]"
        />
      ) : null}

      <MealDetailFooter
        mode={editor.mode}
        isSavingMeal={editor.isSavingMeal}
        isSavingPreset={editor.isSavingPreset}
        isRepeatingMeal={editor.isRepeatingMeal}
        onSavePreset={editor.handleSavePreset}
        onSaveMeal={editor.handleSaveCreate}
        onRepeatToday={editor.handleRepeatToday}
        onUpdateMeal={editor.handleSaveEdit}
      />

      <AddIngredientSheet
        isOpen={editor.isAddSheetOpen}
        defaultHidden={editor.defaultAddHidden}
        onClose={() => editor.setIsAddSheetOpen(false)}
        onAdd={editor.addIngredient}
      />

      <DeleteMealDialog
        isOpen={editor.isDeleteDialogOpen}
        mealTitle={editor.title}
        isDeleting={editor.isDeletingMeal}
        onCancel={() => editor.setIsDeleteDialogOpen(false)}
        onConfirm={editor.handleConfirmDelete}
      />
    </div>
  );
}
