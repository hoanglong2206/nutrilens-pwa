"use client";

import {
  Barcode,
  Minus,
  Package,
  PenLine,
  Plus,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import type { BarcodeProductResult } from "../../services/barcode.service";

interface BarcodeResultSheetProps {
  isOpen: boolean;
  isLoading: boolean;
  product: BarcodeProductResult | null;
  notFoundCode: string | null;
  errorMessage: string | null;
  onLookup: (code: string) => void;
  onSaveProduct: (product: BarcodeProductResult, servings: number) => void;
  onManualEntry: () => void;
  onClose: () => void;
}

export function BarcodeResultSheet({
  isOpen,
  isLoading,
  product,
  notFoundCode,
  errorMessage,
  onLookup,
  onSaveProduct,
  onManualEntry,
  onClose,
}: BarcodeResultSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="barcode-sheet-title"
      backdropClassName="bg-black/60 backdrop-blur-[3px]"
    >
      <BarcodeResultSheetInner
        isLoading={isLoading}
        product={product}
        notFoundCode={notFoundCode}
        errorMessage={errorMessage}
        onLookup={onLookup}
        onSaveProduct={onSaveProduct}
        onManualEntry={onManualEntry}
        onClose={onClose}
      />
    </AnimatedBottomSheet>
  );
}

function BarcodeResultSheetInner({
  isLoading,
  product,
  notFoundCode,
  errorMessage,
  onLookup,
  onSaveProduct,
  onManualEntry,
  onClose,
}: Omit<BarcodeResultSheetProps, "isOpen">) {
  const [codeInput, setCodeInput] = useState(notFoundCode ?? "");
  const [servings, setServings] = useState(1);

  const adjustServings = (delta: number) => {
    setServings((prev) => Math.min(10, Math.max(0.5, Math.round((prev + delta) * 2) / 2)));
  };

  return (
    <>
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <Barcode className="size-5 text-[#006C49]" aria-hidden="true" />
            <h2
              id="barcode-sheet-title"
              className="text-[17px] leading-[22px] font-bold text-[#0F172A]"
            >
              Tra cứu mã vạch
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* Ô nhập mã vạch thủ công — dự phòng cho iOS Safari chưa hỗ trợ BarcodeDetector */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onLookup(codeInput);
          }}
          className="mb-4 flex items-center gap-2"
        >
          <label htmlFor="barcode-manual-input" className="sr-only">
            Nhập mã vạch sản phẩm
          </label>
          <input
            id="barcode-manual-input"
            name="barcode"
            type="text"
            inputMode="numeric"
            value={codeInput}
            onChange={(event) => setCodeInput(event.target.value)}
            placeholder="VD: 8934673606820"
            className="min-h-[44px] min-w-0 flex-1 rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] tabular-nums placeholder:text-[#64748B] focus:border-[#10B981] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || codeInput.trim().length < 6}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] bg-[#10B981] px-3.5 text-[13px] font-semibold text-white disabled:opacity-45"
          >
            <Search className="size-4" aria-hidden="true" />
            <span>Tìm</span>
          </button>
        </form>

        {isLoading ? (
          <div className="flex flex-col gap-3 py-4">
            <div className="h-20 w-full animate-pulse rounded-[16px] bg-[#F1F5F9]" />
            <div className="h-12 w-full animate-pulse rounded-full bg-[#F1F5F9]" />
          </div>
        ) : product ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-3">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-white border border-[#EAECEF]">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Package className="size-7 text-[#64748B]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] leading-5 font-bold text-[#0F172A]">
                  {product.name}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-[#64748B]">
                  {product.brand ? `${product.brand} • ` : ""}
                  {product.servingLabel}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] leading-4 font-semibold text-[#006C49] tabular-nums">
                  <span className="whitespace-nowrap">
                    {Math.round(product.caloriesPerServing * servings)} kcal
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="whitespace-nowrap">
                    Đạm {Math.round(product.proteinPerServing * servings)}g
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="whitespace-nowrap">
                    Tinh bột {Math.round(product.carbsPerServing * servings)}g
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="whitespace-nowrap">
                    Chất béo {Math.round(product.fatPerServing * servings)}g
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[16px] border border-[#EAECEF] bg-white px-4 py-2.5">
              <span className="text-[14px] font-semibold text-[#0F172A]">
                Số hộp / gói
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => adjustServings(-0.5)}
                  aria-label="Giảm khẩu phần"
                  className="inline-flex size-9 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A]"
                >
                  <Minus className="size-4" aria-hidden="true" />
                </button>
                <span className="min-w-[40px] text-center text-[16px] font-bold text-[#0F172A] tabular-nums">
                  {servings}x
                </span>
                <button
                  type="button"
                  onClick={() => adjustServings(0.5)}
                  aria-label="Tăng khẩu phần"
                  className="inline-flex size-9 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSaveProduct(product, servings)}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab transition-colors hover:bg-[#006C49] active:scale-[0.98]"
            >
              Lưu vào Hôm nay
            </button>

            <button
              type="button"
              onClick={onManualEntry}
              className="text-center text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              Không đúng sản phẩm? Nhập tay
            </button>
          </div>
        ) : notFoundCode ? (
          <div className="flex flex-col items-center gap-3 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-5 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-white text-[#64748B]">
              <SearchX className="size-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-[#0F172A]">
                Chưa có sản phẩm mã {notFoundCode}
              </p>
              <p className="mt-0.5 text-[12px] text-[#64748B]">
                Bạn có thể kiểm tra lại dãy số hoặc nhập nhanh thủ công.
              </p>
            </div>
            <button
              type="button"
              onClick={onManualEntry}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2.5 text-[14px] font-semibold text-white"
            >
              <PenLine className="size-4" aria-hidden="true" />
              <span>Nhập tay sản phẩm này</span>
            </button>
          </div>
        ) : errorMessage ? (
          <p className="rounded-[12px] bg-[#FFECEC] px-3 py-2.5 text-center text-[12px] font-medium text-[#40000D]">
            {errorMessage}
          </p>
        ) : (
          <p className="pb-2 text-center text-[12px] leading-4 text-[#64748B]">
            Nhập dãy số dưới mã vạch sản phẩm để tra cứu nhanh từ Open Food Facts (miễn phí).
          </p>
        )}
    </>
  );
}
