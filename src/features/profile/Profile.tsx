"use client";

import { AppToast } from "@/components/layout/ToastViewport";
import { ProfileSkeleton, RefetchProgressBar } from "@/components/loading";
import { LogoutConfirmDialog } from "@/features/auth";
import { ProfileHeaderCard } from "./components/identity/ProfileHeaderCard";
import { AiAssistantGroup } from "./components/settings/AiAssistantGroup";
import { AppDataGroup } from "./components/settings/AppDataGroup";
import { EditGoalsSheet } from "./components/settings/EditGoalsSheet";
import { LocaleUnitSheet } from "./components/settings/LocaleUnitSheet";
import { LogoutCard } from "./components/settings/LogoutCard";
import { MealReminderSheet } from "./components/settings/MealReminderSheet";
import { NutritionGoalGroup } from "./components/settings/NutritionGoalGroup";
import { ProPaywallSheet } from "./components/settings/ProPaywallSheet";
import { PwaInstallGuideSheet } from "./components/settings/PwaInstallGuideSheet";
import { useProfile } from "./hooks/useProfile";

export function Profile() {
  const {
    isInitialLoading,
    isRefetching,
    isSavingGoals,
    isTogglingWorkout,
    isTogglingHiddenCal,
    isStandalonePwa,
    profile,
    preferences,
    reminderSummary,
    localeSummary,
    displayName,
    initials,
    goalLabel,
    macroRatio,
    aiScansUsed,
    aiScansLimit,
    viewMode,
    isEditOpen,
    openEdit,
    closeEdit,
    isPwaGuideOpen,
    openPwaGuide,
    closePwaGuide,
    isReminderOpen,
    openReminder,
    closeReminder,
    isLocaleOpen,
    openLocale,
    closeLocale,
    isPaywallOpen,
    openPaywall,
    closePaywall,
    isLogoutDialogOpen,
    openLogoutDialog,
    closeLogoutDialog,
    handleSaveGoals,
    handleSaveReminders,
    handleSaveLocale,
    handleToggleWorkoutDayBoost,
    handleToggleAutoHiddenCalorie,
    handleExport,
    handleSetViewMode,
    handleLogout,
    toast,
    showToast,
  } = useProfile();

  if (isInitialLoading) {
    return <ProfileSkeleton />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-[26px] leading-[32px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Hồ sơ
          </h1>
        </div>
      </header>
      <RefetchProgressBar active={isRefetching} />

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4">
        <ProfileHeaderCard
          initials={initials}
          displayName={displayName}
          goalLabel={goalLabel}
          heightCm={profile.heightCm}
          weightKg={profile.weightKg}
          targetCalories={profile.dailyTarget.calories}
          onEdit={openEdit}
        />

        <NutritionGoalGroup
          targetCalories={profile.dailyTarget.calories}
          macroRatio={macroRatio}
          workoutDayBoost={profile.workoutDayBoost}
          isToggling={isTogglingWorkout}
          onEditGoals={openEdit}
          onToggleWorkoutDayBoost={handleToggleWorkoutDayBoost}
        />

        <AiAssistantGroup
          autoHiddenCalorie={profile.autoHiddenCalorie}
          isToggling={isTogglingHiddenCal}
          aiScansUsed={aiScansUsed}
          aiScansLimit={aiScansLimit}
          localeSummary={localeSummary}
          onToggleAutoHiddenCalorie={handleToggleAutoHiddenCalorie}
          onOpenPaywall={openPaywall}
          onClickLanguage={openLocale}
        />

        <div>
          <AppDataGroup
            isStandalonePwa={isStandalonePwa}
            reminderSummary={reminderSummary}
            viewMode={viewMode}
            onPinPwaHint={openPwaGuide}
            onReminderHint={openReminder}
            onExport={handleExport}
            onChangeViewMode={handleSetViewMode}
          />

          <LogoutCard onLogout={openLogoutDialog} />
        </div>
      </div>

      {toast ? (
        <AppToast variant={toast.variant} message={toast.message} />
      ) : null}

      <EditGoalsSheet
        isOpen={isEditOpen}
        profile={profile}
        isSaving={isSavingGoals}
        onClose={closeEdit}
        onSave={handleSaveGoals}
      />

      <PwaInstallGuideSheet
        isOpen={isPwaGuideOpen}
        onClose={closePwaGuide}
      />

      <MealReminderSheet
        isOpen={isReminderOpen}
        value={preferences.reminders}
        onClose={closeReminder}
        onSave={handleSaveReminders}
      />

      <LocaleUnitSheet
        isOpen={isLocaleOpen}
        language={preferences.language}
        energyUnit={preferences.energyUnit}
        weightUnit={preferences.weightUnit}
        onClose={closeLocale}
        onSave={handleSaveLocale}
      />

      <ProPaywallSheet
        isOpen={isPaywallOpen}
        onClose={closePaywall}
        onNotify={(msg) => showToast(msg)}
      />

      <LogoutConfirmDialog
        isOpen={isLogoutDialogOpen}
        onCancel={closeLogoutDialog}
        onConfirm={handleLogout}
      />
    </div>
  );
}
