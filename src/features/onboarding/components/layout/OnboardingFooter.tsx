"use client";

import type { ReactNode } from "react";

interface OnboardingFooterProps {
  primaryLabel: string;
  primaryIcon?: ReactNode;
  primaryTrailingIcon?: ReactNode;
  onPrimaryClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
  helperLinkPrefix?: string;
  helperLinkLabel?: string;
  onHelperLinkClick?: () => void;
}

export function OnboardingFooter({
  primaryLabel,
  primaryIcon,
  primaryTrailingIcon,
  onPrimaryClick,
  secondaryLabel,
  onSecondaryClick,
  helperLinkPrefix,
  helperLinkLabel,
  onHelperLinkClick,
}: OnboardingFooterProps) {
  return (
    <footer className="sticky bottom-0 z-20 border-t border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom,0px),16px)] backdrop-blur-md">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onPrimaryClick}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-3.5 text-[15px] leading-5 font-semibold text-white shadow-fab transition-colors duration-150 hover:bg-[#006C49] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
        >
          {primaryIcon}
          <span>{primaryLabel}</span>
          {primaryTrailingIcon}
        </button>

        {secondaryLabel && onSecondaryClick ? (
          <button
            type="button"
            onClick={onSecondaryClick}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full py-2 text-[14px] leading-[18px] font-semibold text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none"
          >
            {secondaryLabel}
          </button>
        ) : null}

        {helperLinkLabel && onHelperLinkClick ? (
          <div className="flex items-center justify-center pt-0.5">
            <button
              type="button"
              onClick={onHelperLinkClick}
              className="inline-flex min-h-[36px] items-center gap-1 px-2 text-[13px] leading-[18px] text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none"
            >
              {helperLinkPrefix ? <span>{helperLinkPrefix}</span> : null}
              <span className="font-semibold text-[#006C49] underline-offset-2 hover:underline">
                {helperLinkLabel}
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </footer>
  );
}
