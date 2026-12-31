"use client";

import { Barcode } from "lucide-react";
import { AiScanErrorSheet } from "./components/controls/AiScanErrorSheet";
import { BarcodeResultSheet } from "./components/controls/BarcodeResultSheet";
import { ContextTagBar } from "./components/controls/ContextTagBar";
import { ScanModeSwitcher } from "./components/controls/ScanModeSwitcher";
import { ShutterDock } from "./components/controls/ShutterDock";
import { AiScanningOverlay } from "./components/viewfinder/AiScanningOverlay";
import { CameraViewfinder } from "./components/viewfinder/CameraViewfinder";
import { FallbackCaptureView } from "./components/viewfinder/FallbackCaptureView";
import { TopOverlayBar } from "./components/viewfinder/TopOverlayBar";
import { useCameraCapture } from "./hooks/useCameraCapture";

export function MealScanner() {
  const {
    videoRef,
    galleryInputRef,
    fallbackCameraInputRef,
    mode,
    cameraState,
    cameraNotice,
    contextTags,
    note,
    setNote,
    isNoteOpen,
    setIsNoteOpen,
    flashEnabled,
    isAnalyzing,
    scanStage,
    previewUrl,
    canRetry,
    scanError,
    isBarcodeSheetOpen,
    isBarcodeLoading,
    barcodeProduct,
    barcodeNotFoundCode,
    barcodeError,
    toggleFlash,
    toggleContextTag,
    handleSelectMode,
    handleCapture,
    handleRetry,
    handleDismissError,
    handleUsePresets,
    handleManualEntry,
    handleLookupBarcode,
    handleOpenBarcodeSheet,
    handleCloseBarcodeSheet,
    handleSaveBarcodeProduct,
    handleFileChange,
    handleOpenGallery,
    handleOpenFallbackCamera,
    handleClose,
  } = useCameraCapture();

  return (
    <div className="relative mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-[#020617] text-white">
      {/* Hidden file inputs: Gallery & iOS Camera Fallback */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Chọn ảnh từ thư viện"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void handleFileChange(file);
        }}
      />
      <input
        ref={fallbackCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Chụp ảnh bữa ăn bằng camera máy"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void handleFileChange(file);
        }}
      />

      <CameraViewfinder
        videoRef={videoRef}
        mode={mode}
        isActive={cameraState === "active"}
      />

      <TopOverlayBar
        mode={mode}
        flashEnabled={flashEnabled}
        onClose={handleClose}
        onToggleFlash={() => void toggleFlash()}
      />

      {cameraState !== "active" ? (
        <FallbackCaptureView
          isInitializing={cameraState === "initializing"}
          notice={cameraNotice}
          onOpenCamera={handleOpenFallbackCamera}
          onOpenGallery={handleOpenGallery}
        />
      ) : null}

      {/* Vùng điều khiển ngón cái (Thumb Zone) */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 pb-[max(env(safe-area-inset-bottom,0px),18px)]">
        {mode === "barcode" ? (
          <div className="flex justify-center px-4">
            <button
              type="button"
              onClick={handleOpenBarcodeSheet}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/25 bg-black/55 px-4 py-2 text-[13px] font-semibold text-white backdrop-blur-md transition-colors hover:border-[#10B981] hover:bg-black/70 active:scale-95"
            >
              <Barcode className="size-4 text-[#10B981]" aria-hidden="true" />
              <span>Nhập mã vạch thủ công</span>
            </button>
          </div>
        ) : (
          <ContextTagBar
            selectedTags={contextTags}
            note={note}
            isNoteOpen={isNoteOpen}
            onToggleTag={toggleContextTag}
            onChangeNote={setNote}
            onToggleNoteOpen={() => setIsNoteOpen((prev) => !prev)}
          />
        )}

        <ScanModeSwitcher mode={mode} onSelectMode={handleSelectMode} />

        <ShutterDock
          disabled={isAnalyzing}
          isNoteOpen={isNoteOpen}
          hasNote={note.trim().length > 0}
          onOpenGallery={handleOpenGallery}
          onCapture={() => void handleCapture()}
          onToggleNote={() => setIsNoteOpen((prev) => !prev)}
        />
      </div>

      {isAnalyzing ? (
        <AiScanningOverlay
          previewUrl={previewUrl}
          contextTags={contextTags}
          stage={scanStage}
        />
      ) : null}

      <AiScanErrorSheet
        error={scanError}
        canRetry={canRetry}
        onRetry={handleRetry}
        onUsePresets={handleUsePresets}
        onManualEntry={handleManualEntry}
        onClose={handleDismissError}
      />

      <BarcodeResultSheet
        isOpen={isBarcodeSheetOpen}
        isLoading={isBarcodeLoading}
        product={barcodeProduct}
        notFoundCode={barcodeNotFoundCode}
        errorMessage={barcodeError}
        onLookup={(code) => void handleLookupBarcode(code)}
        onSaveProduct={(product, servings) =>
          void handleSaveBarcodeProduct(product, servings)
        }
        onManualEntry={handleManualEntry}
        onClose={handleCloseBarcodeSheet}
      />
    </div>
  );
}
