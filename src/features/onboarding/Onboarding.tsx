"use client";

import { ArrowRight, Camera } from "lucide-react";
import { OnboardingFooter } from "./components/layout/OnboardingFooter";
import { OnboardingHeader } from "./components/layout/OnboardingHeader";
import { EditMacroSheet } from "./components/steps/EditMacroSheet";
import { Step1Welcome } from "./components/steps/Step1Welcome";
import { Step2Goal } from "./components/steps/Step2Goal";
import { Step3BodyMetrics } from "./components/steps/Step3BodyMetrics";
import { Step4Lifestyle } from "./components/steps/Step4Lifestyle";
import { Step5PlanSummary } from "./components/steps/Step5PlanSummary";
import { Step6PwaInstall } from "./components/steps/Step6PwaInstall";
import { useOnboardingFlow } from "./hooks/useOnboardingFlow";

export function Onboarding() {
  const flow = useOnboardingFlow();

  const footerConfig = (() => {
    switch (flow.step) {
      case 1:
        return {
          primaryLabel: "Bắt đầu thiết lập (30 giây)",
          primaryTrailingIcon: (
            <ArrowRight className="size-[18px]" aria-hidden="true" />
          ),
          onPrimaryClick: flow.goNext,
          helperLinkPrefix: "Đã có tài khoản?",
          helperLinkLabel: "Đăng nhập",
          onHelperLinkClick: flow.openLoginNotice,
        };
      case 2:
      case 3:
        return {
          primaryLabel: "Tiếp tục",
          onPrimaryClick: flow.goNext,
        };
      case 4:
        return {
          primaryLabel: "Xem lộ trình của tôi",
          onPrimaryClick: flow.goNext,
        };
      case 5:
        return {
          primaryLabel: "Lưu mục tiêu & Tiếp tục",
          onPrimaryClick: flow.goNext,
        };
      case 6:
        return {
          primaryLabel: "Chụp bữa ăn đầu tiên",
          primaryIcon: <Camera className="size-5" aria-hidden="true" />,
          onPrimaryClick: flow.finishToScan,
          secondaryLabel: "Bỏ qua",
          onSecondaryClick: flow.finishToHome,
        };
    }
  })();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between bg-[#F7F8FA] text-[#0F172A]">
      <OnboardingHeader
        step={flow.step}
        totalSteps={flow.totalSteps}
        onBack={flow.goBack}
      />

      <main className="flex flex-1 flex-col px-4 pt-1">
        {flow.step === 1 ? (
          <Step1Welcome
            isLoginNoticeOpen={flow.isLoginNoticeOpen}
            onCloseLoginNotice={flow.closeLoginNotice}
            onEnterAsExistingUser={flow.enterAsExistingUser}
          />
        ) : null}

        {flow.step === 2 ? (
          <Step2Goal
            selectedGoal={flow.form.goal}
            onSelectGoal={(goal) => flow.updateForm("goal", goal)}
          />
        ) : null}

        {flow.step === 3 ? (
          <Step3BodyMetrics
            gender={flow.form.gender}
            age={flow.form.age}
            heightCm={flow.form.heightCm}
            weightKg={flow.form.weightKg}
            validationError={flow.validationError}
            onChangeGender={(gender) => flow.updateForm("gender", gender)}
            onChangeAge={(age) => flow.updateForm("age", age)}
            onChangeHeightCm={(heightCm) =>
              flow.updateForm("heightCm", heightCm)
            }
            onChangeWeightKg={(weightKg) =>
              flow.updateForm("weightKg", weightKg)
            }
          />
        ) : null}

        {flow.step === 4 ? (
          <Step4Lifestyle
            activityLevel={flow.form.activityLevel}
            eatingHabit={flow.form.eatingHabit}
            onSelectActivityLevel={(level) =>
              flow.updateForm("activityLevel", level)
            }
            onSelectEatingHabit={(habit) =>
              flow.updateForm("eatingHabit", habit)
            }
          />
        ) : null}

        {flow.step === 5 ? (
          <Step5PlanSummary
            bmr={flow.bmr}
            tdee={flow.tdee}
            target={flow.activeTarget}
            isCustomTarget={flow.isCustomTarget}
            onOpenEdit={flow.openEditMacro}
          />
        ) : null}

        {flow.step === 6 ? (
          <Step6PwaInstall
            cameraStatus={flow.cameraStatus}
            onRequestCamera={flow.requestCameraPermission}
          />
        ) : null}
      </main>

      <OnboardingFooter {...footerConfig} />

      <EditMacroSheet
        isOpen={flow.isEditMacroOpen}
        currentTarget={flow.activeTarget}
        recommendedTarget={flow.recommendedTarget}
        onClose={flow.closeEditMacro}
        onApply={flow.applyCustomTarget}
        onReset={flow.resetToRecommendedTarget}
      />
    </div>
  );
}
