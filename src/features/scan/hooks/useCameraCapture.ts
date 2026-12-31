"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
import { APP_ROUTES } from "@/constant/routes";
import { inferMealSlotByHour } from "@/domain/date";
import { apiClient } from "@/lib/axios/client";
import { type MealRecord, useAppStore } from "@/stores";
import type { ScanAnalysisStage } from "../components/viewfinder/AiScanningOverlay";
import {
  type BarcodeProductResult,
  detectBarcodeFromVideo,
  isNativeBarcodeDetectorSupported,
  lookupBarcodeProduct,
} from "../services/barcode.service";
import {
  compressImageFile,
  compressVideoFrame,
} from "../services/image-compressor";
import { analyzeMealImage, ScanAnalyzeError } from "../services/scan.service";
import { useScanDraftStore } from "../stores/useScanDraftStore";
import type { ScanErrorState, ScanMode } from "../types";

export type CameraState = "initializing" | "active" | "fallback";

export function useCameraCapture() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const addMeal = useAppStore((state) => state.addMeal);
  const setDraft = useScanDraftStore((state) => state.setDraft);
  const clearDraft = useScanDraftStore((state) => state.clearDraft);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const fallbackCameraInputRef = useRef<HTMLInputElement | null>(null);
  const barcodeBusyRef = useRef(false);

  const [mode, setMode] = useState<ScanMode>("photo");
  const [cameraState, setCameraState] = useState<CameraState>("initializing");
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [contextTags, setContextTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStage, setScanStage] = useState<ScanAnalysisStage>("compressing");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastImageDataUrl, setLastImageDataUrl] = useState<string | null>(null);
  const [scanError, setScanError] = useState<ScanErrorState | null>(null);

  // Barcode lookup states (Open Food Facts + BarcodeDetector native)
  const [isBarcodeSheetOpen, setIsBarcodeSheetOpen] = useState(false);
  const [isBarcodeLoading, setIsBarcodeLoading] = useState(false);
  const [barcodeProduct, setBarcodeProduct] =
    useState<BarcodeProductResult | null>(null);
  const [barcodeNotFoundCode, setBarcodeNotFoundCode] = useState<string | null>(
    null,
  );
  const [barcodeError, setBarcodeError] = useState<string | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        if (!cancelled) {
          setCameraState("fallback");
          setCameraNotice(
            "Trình duyệt chưa hỗ trợ mở camera trực tiếp. Bạn có thể chụp hoặc chọn ảnh bên dưới.",
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState("active");
        setCameraNotice(null);
      } catch {
        if (!cancelled) {
          setCameraState("fallback");
          setCameraNotice(
            "Chưa có quyền mở camera trực tiếp (hoặc đang dùng kết nối HTTP). Bạn vẫn có thể chụp hoặc tải ảnh từ máy.",
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const toggleFlash = useCallback(async () => {
    const next = !flashEnabled;
    setFlashEnabled(next);

    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== "function") return;

    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
    } catch {
      // Một số thiết bị/iOS Safari không hỗ trợ torch qua WebRTC — vẫn giữ trạng thái UI an toàn.
    }
  }, [flashEnabled]);

  const toggleContextTag = useCallback((tag: string) => {
    setContextTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: ScanMode) => {
      if (nextMode === "preset") {
        stopCameraStream();
        router.push(`${APP_ROUTES.JOURNAL}?tab=presets`);
        return;
      }
      setMode(nextMode);
      setScanError(null);
    },
    [router, stopCameraStream],
  );

  const runAnalysis = useCallback(
    async (imageDataUrl: string) => {
      setScanError(null);
      setPreviewUrl(imageDataUrl);
      setLastImageDataUrl(imageDataUrl);
      setIsAnalyzing(true);
      setScanStage("vision");

      const groundingTimer = window.setTimeout(() => {
        setScanStage("grounding");
      }, 1_800);

      try {
        const result = await analyzeMealImage({
          imageDataUrl,
          contextTags,
          note,
          mode,
        });
        window.clearTimeout(groundingTimer);
        setScanStage("grounding");
        setDraft(result);
        stopCameraStream();
        router.push(APP_ROUTES.mealDetail("new"));
      } catch (error) {
        window.clearTimeout(groundingTimer);
        setIsAnalyzing(false);
        if (error instanceof ScanAnalyzeError) {
          setScanError({ kind: error.kind, message: error.message });
        } else {
          setScanError({
            kind: "offline",
            message:
              error instanceof Error && error.message
                ? error.message
                : "Không có kết nối mạng. Vui lòng thử lại.",
          });
        }
      }
    },
    [contextTags, mode, note, router, setDraft, stopCameraStream],
  );

  const handleRetry = useCallback(() => {
    if (!lastImageDataUrl || isAnalyzing) return;
    void runAnalysis(lastImageDataUrl);
  }, [isAnalyzing, lastImageDataUrl, runAnalysis]);

  const handleDismissError = useCallback(() => {
    setScanError(null);
  }, []);

  const handleUsePresets = useCallback(() => {
    stopCameraStream();
    setScanError(null);
    router.push(`${APP_ROUTES.JOURNAL}?tab=presets`);
  }, [router, stopCameraStream]);

  const handleLookupBarcode = useCallback(async (rawCode: string) => {
    const cleaned = rawCode.trim();
    if (!cleaned || barcodeBusyRef.current) return;

    barcodeBusyRef.current = true;
    setIsBarcodeSheetOpen(true);
    setIsBarcodeLoading(true);
    setBarcodeProduct(null);
    setBarcodeNotFoundCode(null);
    setBarcodeError(null);

    try {
      const result = await lookupBarcodeProduct(cleaned);
      if (result) {
        setBarcodeProduct(result);
      } else {
        setBarcodeNotFoundCode(cleaned);
      }
    } catch (error) {
      setBarcodeError(
        error instanceof Error
          ? error.message
          : "Không thể tra cứu mã vạch. Vui lòng thử lại.",
      );
    } finally {
      setIsBarcodeLoading(false);
      barcodeBusyRef.current = false;
    }
  }, []);

  // Tự động quét mã vạch từ luồng video trên trình duyệt hỗ trợ native BarcodeDetector
  useEffect(() => {
    if (
      mode !== "barcode" ||
      cameraState !== "active" ||
      isBarcodeSheetOpen ||
      isAnalyzing ||
      !isNativeBarcodeDetectorSupported()
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (barcodeBusyRef.current || !videoRef.current) return;
      if (videoRef.current.readyState < 2) return;
      void detectBarcodeFromVideo(videoRef.current).then((code) => {
        if (code) {
          void handleLookupBarcode(code);
        }
      });
    }, 800);

    return () => {
      window.clearInterval(timer);
    };
  }, [cameraState, handleLookupBarcode, isAnalyzing, isBarcodeSheetOpen, mode]);

  const handleOpenBarcodeSheet = useCallback(() => {
    setBarcodeError(null);
    setIsBarcodeSheetOpen(true);
  }, []);

  const handleCloseBarcodeSheet = useCallback(() => {
    setIsBarcodeSheetOpen(false);
  }, []);

  const handleSaveBarcodeProduct = useCallback(
    async (product: BarcodeProductResult, servings: number) => {
      const nowDate = new Date();
      const nowIso = nowDate.toISOString();
      const roundedServings = Math.max(0.5, Math.round(servings * 2) / 2);
      const record: MealRecord = {
        id: `meal-${nowDate.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        title: product.brand
          ? `${product.name} (${product.brand})`
          : product.name,
        mealSlot: inferMealSlotByHour(nowDate.getHours()),
        loggedAt: nowIso,
        createdAt: nowIso,
        imageUrl: product.imageUrl,
        confidence: 95,
        contextTags: ["Mã vạch"],
        note: `Mã vạch: ${product.barcode}`,
        portionMultiplier: 1,
        items: [
          {
            id: `item-${nowDate.getTime()}`,
            name: product.name,
            amountLabel: `${roundedServings}x (${product.servingLabel})`,
            calories: Math.round(product.caloriesPerServing * roundedServings),
            protein: Math.round(product.proteinPerServing * roundedServings),
            carbs: Math.round(product.carbsPerServing * roundedServings),
            fat: Math.round(product.fatPerServing * roundedServings),
            confidence: 95,
          },
        ],
      };

      addMeal(record);
      if (!ENABLE_MOCK_DATA) {
        try {
          await apiClient.post("/meals", record);
          void queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.meals.all(),
          });
          void queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.trends.all(),
          });
        } catch {
          // Vẫn giữ dữ liệu local vừa lưu để người dùng không bị mất bữa ăn khi mạng yếu.
        }
      }

      stopCameraStream();
      setIsBarcodeSheetOpen(false);
      router.push(APP_ROUTES.HOME);
    },
    [addMeal, queryClient, router, stopCameraStream],
  );

  const handleManualEntry = useCallback(() => {
    stopCameraStream();
    clearDraft();
    setScanError(null);
    setIsBarcodeSheetOpen(false);
    router.push(`${APP_ROUTES.mealDetail("new")}?manual=true`);
  }, [clearDraft, router, stopCameraStream]);

  const handleCapture = useCallback(async () => {
    if (isAnalyzing) return;

    if (mode === "barcode") {
      if (
        cameraState === "active" &&
        videoRef.current &&
        videoRef.current.readyState >= 2 &&
        isNativeBarcodeDetectorSupported()
      ) {
        const detected = await detectBarcodeFromVideo(videoRef.current);
        if (detected) {
          await handleLookupBarcode(detected);
          return;
        }
      }
      handleOpenBarcodeSheet();
      return;
    }

    if (
      cameraState === "active" &&
      videoRef.current &&
      videoRef.current.readyState >= 2
    ) {
      try {
        setIsAnalyzing(true);
        setScanStage("compressing");
        const compressed = compressVideoFrame(videoRef.current);
        await runAnalysis(compressed.dataUrl);
      } catch {
        setIsAnalyzing(false);
        setScanError({
          kind: "unknown",
          message: "Không chụp được khung hình camera. Hãy thử chọn ảnh.",
        });
      }
      return;
    }

    // Fallback mượt sang hộp chụp camera gốc trên iOS khi stream chưa sẵn sàng
    fallbackCameraInputRef.current?.click();
  }, [
    cameraState,
    handleLookupBarcode,
    handleOpenBarcodeSheet,
    isAnalyzing,
    mode,
    runAnalysis,
  ]);

  const handleFileChange = useCallback(
    async (file: File | null | undefined) => {
      if (!file || isAnalyzing) return;
      setScanError(null);
      try {
        setIsAnalyzing(true);
        setScanStage("compressing");
        const compressed = await compressImageFile(file);
        await runAnalysis(compressed.dataUrl);
      } catch {
        setIsAnalyzing(false);
        setScanError({
          kind: "unknown",
          message:
            "Không thể xử lý tệp ảnh đã chọn. Vui lòng chọn ảnh JPEG/PNG khác.",
        });
      }
    },
    [isAnalyzing, runAnalysis],
  );

  const handleOpenGallery = useCallback(() => {
    if (isAnalyzing) return;
    galleryInputRef.current?.click();
  }, [isAnalyzing]);

  const handleOpenFallbackCamera = useCallback(() => {
    if (isAnalyzing) return;
    fallbackCameraInputRef.current?.click();
  }, [isAnalyzing]);

  const handleClose = useCallback(() => {
    stopCameraStream();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(APP_ROUTES.HOME);
  }, [router, stopCameraStream]);

  return {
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
    canRetry: Boolean(lastImageDataUrl),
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
  };
}
