"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
import { APP_ROUTES } from "@/constant/routes";
import { formatTimeHHmm, inferMealSlotByHour } from "@/domain/date";
import {
  calculateNutritionFromItems,
  type MealIngredientItem,
  type PortionMultiplierValue,
  PORTION_MULTIPLIERS,
} from "@/domain/nutrition";
import { useScanDraftStore, type ScanDraftResult } from "@/features/scan";
import { useIsHydrated } from "@/hooks";
import {
  type MealPreset,
  type MealRecord,
  type MealSlot,
  useAppStore,
} from "@/stores";
import { mealDetailService } from "../services/meal-detail.service";
import type {
  AddIngredientInput,
  EditableHiddenItem,
  EditableIngredientItem,
  MealDetailMode,
  MealDetailToast,
} from "../types";

export interface MealDetailInitialState {
  key: string;
  mode: MealDetailMode;
  existingMealId: string | null;
  title: string;
  mealSlot: MealSlot;
  loggedAt: string;
  imageUrl?: string;
  confidence?: number;
  contextTags: string[];
  note: string;
  visualReasoning?: string;
  portionMultiplier: PortionMultiplierValue;
  ingredients: EditableIngredientItem[];
  hiddenItems: EditableHiddenItem[];
}

function parseAmountLabel(label: string): { value: number; unit: string } {
  const match = label.trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) {
    return { value: 100, unit: "g" };
  }
  const value = Number.parseFloat(match[1]);
  const unit = match[2].trim() || "g";
  return {
    value: Number.isFinite(value) && value > 0 ? value : 100,
    unit,
  };
}

function toEditableIngredient(
  item: MealIngredientItem,
): EditableIngredientItem {
  const parsed = parseAmountLabel(item.amountLabel);
  return {
    ...item,
    baseAmount: parsed.value,
    amountUnit: parsed.unit,
    baseCalories: item.calories,
    baseProtein: item.protein,
    baseCarbs: item.carbs,
    baseFat: item.fat,
  };
}

function normalizeMultiplier(value: number): PortionMultiplierValue {
  if (PORTION_MULTIPLIERS.includes(value as PortionMultiplierValue)) {
    return value as PortionMultiplierValue;
  }
  return 1;
}

function createFallbackCreateDraft(): ScanDraftResult {
  const now = new Date();
  return {
    title: "Cơm tấm sườn nướng",
    mealSlot: inferMealSlotByHour(now.getHours()),
    confidence: 94,
    imageUrl: "/images/com_tam_suon.jpg",
    contextTags: ["Ăn ngoài quán"],
    note: "",
    createdAt: now.toISOString(),
    items: [
      {
        id: "fallback-rice",
        name: "Cơm trắng",
        amountLabel: "150g",
        calories: 195,
        protein: 4,
        carbs: 43,
        fat: 0,
        confidence: 96,
      },
      {
        id: "fallback-pork",
        name: "Sườn cốt lết nướng",
        amountLabel: "130g",
        calories: 320,
        protein: 33,
        carbs: 4,
        fat: 18,
        confidence: 94,
      },
      {
        id: "fallback-veggies",
        name: "Đồ chua & dưa leo",
        amountLabel: "40g",
        calories: 15,
        protein: 1,
        carbs: 3,
        fat: 0,
        confidence: 91,
      },
    ],
    hiddenItems: [
      {
        id: "fallback-oil",
        name: "Mỡ hành & dầu phết",
        amountLabel: "1 thìa",
        calories: 95,
        protein: 0,
        carbs: 1,
        fat: 10,
        confidence: 84,
        isHiddenFat: true,
        selected: true,
      },
      {
        id: "fallback-sauce",
        name: "Nước mắm pha đường",
        amountLabel: "2 thìa",
        calories: 40,
        protein: 1,
        carbs: 10,
        fat: 0,
        confidence: 82,
        isHiddenFat: true,
        selected: true,
      },
      {
        id: "fallback-broth",
        name: "Nước canh",
        amountLabel: "1 chén",
        calories: 30,
        protein: 1,
        carbs: 3,
        fat: 1,
        confidence: 78,
        isHiddenFat: true,
        selected: false,
      },
    ],
  };
}

function buildMealItemsPayload(
  ingredients: readonly EditableIngredientItem[],
  hiddenItems: readonly EditableHiddenItem[],
): MealIngredientItem[] {
  const main: MealIngredientItem[] = ingredients.map((item) => ({
    id: item.id,
    name: item.name,
    amountLabel: item.amountLabel,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    confidence: item.confidence,
    foodCatalogId: item.foodCatalogId,
    userFoodCatalogId: item.userFoodCatalogId,
    estimatedGrams: item.estimatedGrams,
    aiEstimatedGrams: item.aiEstimatedGrams,
    minGrams: item.minGrams,
    maxGrams: item.maxGrams,
    cookingMethod: item.cookingMethod,
    foodGroup: item.foodGroup,
    groundingSource: item.groundingSource,
    biasFactorApplied: item.biasFactorApplied,
  }));
  const selectedHidden: MealIngredientItem[] = hiddenItems
    .filter((item) => item.selected)
    .map((item) => ({
      id: item.id,
      name: item.name,
      amountLabel: item.amountLabel,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      confidence: item.confidence,
      estimatedGrams: item.estimatedGrams,
      foodGroup: item.foodGroup ?? "fat_sauce",
      groundingSource: item.groundingSource,
      isHiddenFat: true,
    }));
  return [...main, ...selectedHidden];
}

export function useMealDetailSource(mealId: string, isManualEntry = false) {
  const router = useRouter();
  const isHydrated = useIsHydrated();
  const mode: MealDetailMode = mealId === "new" ? "create" : "edit";

  const scanDraft = useScanDraftStore((state) => state.draft);
  const meals = useAppStore((state) => state.meals);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);

  useEffect(() => {
    if (ENABLE_MOCK_DATA) {
      ensureSeeded();
    }
  }, [ensureSeeded]);

  const localMeal = useMemo(
    () =>
      mode === "edit" && ENABLE_MOCK_DATA
        ? meals.find((m) => m.id === mealId) ?? null
        : null,
    [mealId, meals, mode],
  );

  const mealQuery = useQuery({
    queryKey: QUERY_KEYS.meals.detail(mealId),
    queryFn: () => mealDetailService.fetchMealById(mealId),
    enabled: Boolean(isHydrated && mode === "edit" && !localMeal),
    retry: false,
    staleTime: 60_000,
  });

  const existingMeal = localMeal ?? mealQuery.data ?? null;

  const initialState: MealDetailInitialState | null = useMemo(() => {
    if (!isHydrated) return null;

    if (mode === "create") {
      const source = isManualEntry
        ? {
            title: "Bữa ăn mới",
            mealSlot: inferMealSlotByHour(new Date().getHours()),
            confidence: 100,
            imageUrl: "",
            contextTags: [],
            note: "",
            createdAt: new Date().toISOString(),
            items: [],
            hiddenItems: [],
          }
        : (scanDraft ??
          (ENABLE_MOCK_DATA
            ? createFallbackCreateDraft()
            : {
                title: "Bữa ăn mới",
                mealSlot: inferMealSlotByHour(new Date().getHours()),
                confidence: 100,
                imageUrl: "",
                contextTags: [],
                note: "",
                createdAt: new Date().toISOString(),
                items: [],
                hiddenItems: [],
              }));
      return {
        key: `create:${isManualEntry ? "manual" : source.createdAt}`,
        mode: "create",
        existingMealId: null,
        title: source.title,
        mealSlot: source.mealSlot,
        loggedAt: source.createdAt,
        imageUrl: source.imageUrl || undefined,
        confidence: source.confidence,
        contextTags: source.contextTags,
        note: source.note ?? "",
        visualReasoning: source.visualReasoning,
        portionMultiplier: 1,
        ingredients: source.items.map(toEditableIngredient),
        hiddenItems: source.hiddenItems.map((item) => ({
          ...item,
          isHiddenFat: true,
          selected: item.selected,
        })),
      };
    }

    if (!existingMeal) return null;

    return {
      key: `edit:${existingMeal.id}`,
      mode: "edit",
      existingMealId: existingMeal.id,
      title: existingMeal.title,
      mealSlot: existingMeal.mealSlot,
      loggedAt: existingMeal.loggedAt,
      imageUrl: existingMeal.imageUrl,
      confidence: existingMeal.confidence,
      contextTags: existingMeal.contextTags,
      note: existingMeal.note ?? "",
      visualReasoning: existingMeal.visualReasoning,
      portionMultiplier: normalizeMultiplier(existingMeal.portionMultiplier),
      ingredients: existingMeal.items
        .filter((item) => !item.isHiddenFat)
        .map(toEditableIngredient),
      hiddenItems: existingMeal.items
        .filter((item) => Boolean(item.isHiddenFat))
        .map((item) => ({
          ...item,
          isHiddenFat: true,
          selected: true,
        })),
    };
  }, [existingMeal, isHydrated, isManualEntry, mode, scanDraft]);

  const isNotFound =
    isHydrated &&
    mode === "edit" &&
    !localMeal &&
    !mealQuery.isLoading &&
    !mealQuery.isFetching &&
    initialState === null;

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(APP_ROUTES.HOME);
  }, [router]);

  return {
    isReady: initialState !== null,
    isNotFound,
    initialState,
    handleBack,
  };
}

export function useMealDetailEditor(initial: MealDetailInitialState) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearDraft = useScanDraftStore((state) => state.clearDraft);
  const addMeal = useAppStore((state) => state.addMeal);
  const updateMeal = useAppStore((state) => state.updateMeal);
  const deleteMeal = useAppStore((state) => state.deleteMeal);
  const addPreset = useAppStore((state) => state.addPreset);

  const createMealMutation = useMutation({
    mutationFn: (meal: MealRecord) => mealDetailService.createMeal(meal),
    onMutate: (meal) => addMeal(meal),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const updateMealMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<MealRecord> }) =>
      mealDetailService.updateMeal(id, patch),
    onMutate: ({ id, patch }) => updateMeal(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const deleteMealMutation = useMutation({
    mutationFn: (id: string) => mealDetailService.deleteMeal(id),
    onMutate: (id) => deleteMeal(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const savePresetMutation = useMutation({
    mutationFn: (preset: MealPreset) => mealDetailService.savePreset(preset),
    onMutate: (preset) => addPreset(preset),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.presets.all() });
    },
    onError: () => {},
  });

  const [title, setTitle] = useState(initial.title);
  const [note, setNote] = useState(initial.note);
  const [mealSlot, setMealSlot] = useState<MealSlot>(initial.mealSlot);
  const [portionMultiplier, setPortionMultiplier] =
    useState<PortionMultiplierValue>(initial.portionMultiplier);
  const [ingredients, setIngredients] = useState<EditableIngredientItem[]>(
    initial.ingredients,
  );
  const [hiddenItems, setHiddenItems] = useState<EditableHiddenItem[]>(
    initial.hiddenItems,
  );
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [defaultAddHidden, setDefaultAddHidden] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [toast, setToast] = useState<MealDetailToast | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: MealDetailToast["tone"] = "success") => {
      setToast({ message, tone });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3500);
    },
    [],
  );

  const cloneMealMutation = useMutation({
    mutationFn: (sourceMealId: string) =>
      mealDetailService.cloneMeal(sourceMealId),
    onSuccess: (cloned) => {
      addMeal(cloned);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {
      showToast("Không thể ghi lại bữa ăn lúc này", "info");
    },
  });

  const activeItems = useMemo(
    () => [
      ...ingredients,
      ...hiddenItems.filter((item) => item.selected),
    ],
    [hiddenItems, ingredients],
  );

  // Luôn tính động từ danh sách nguyên liệu + hệ số khẩu phần
  const totals = useMemo(
    () => calculateNutritionFromItems(activeItems, portionMultiplier),
    [activeItems, portionMultiplier],
  );

  const hiddenTotals = useMemo(
    () =>
      calculateNutritionFromItems(
        hiddenItems.filter((item) => item.selected),
        portionMultiplier,
      ),
    [hiddenItems, portionMultiplier],
  );

  const timeLabel = useMemo(
    () => (initial.loggedAt ? formatTimeHHmm(initial.loggedAt) : ""),
    [initial.loggedAt],
  );

  const toggleHiddenItem = useCallback((id: string) => {
    setHiddenItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item,
      ),
    );
  }, []);

  const updateIngredientAmount = useCallback((id: string, nextAmount: number) => {
    const safeAmount = Math.max(1, Math.min(2000, Math.round(nextAmount)));
    setIngredients((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const ratio = safeAmount / Math.max(item.baseAmount, 1);
        const isMassUnit = item.amountUnit === "g" || item.amountUnit === "ml";
        return {
          ...item,
          amountLabel: `${safeAmount}${item.amountUnit}`,
          // Cập nhật khối lượng cuối cùng; GIỮ NGUYÊN `aiEstimatedGrams` gốc để chống cộng dồn bias!
          estimatedGrams: isMassUnit ? safeAmount : item.estimatedGrams,
          calories: Math.round(item.baseCalories * ratio),
          protein: Math.round(item.baseProtein * ratio),
          carbs: Math.round(item.baseCarbs * ratio),
          fat: Math.round(item.baseFat * ratio),
        };
      }),
    );
  }, []);

  /**
   * Khi người dùng tự sửa tên nguyên liệu, reset liên kết catalog để tránh
   * gán sai mật độ /100g của món cũ và đánh dấu `groundingSource = "manual"`.
   */
  const updateIngredientName = useCallback((id: string, nextName: string) => {
    setIngredients((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.name === nextName) return item;
        return {
          ...item,
          name: nextName,
          foodCatalogId: undefined,
          userFoodCatalogId: undefined,
          groundingSource: "manual",
        };
      }),
    );
  }, []);

  const removeIngredient = useCallback((id: string) => {
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const openAddSheet = useCallback((asHidden = false) => {
    setDefaultAddHidden(asHidden);
    setIsAddSheetOpen(true);
  }, []);

  const addIngredient = useCallback(
    (input: AddIngredientInput) => {
      const id = `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (input.isHiddenFat) {
        setHiddenItems((prev) => [
          ...prev,
          {
            id,
            name: input.name,
            amountLabel: input.amountLabel,
            calories: input.calories,
            protein: input.protein,
            carbs: input.carbs,
            fat: input.fat,
            isHiddenFat: true,
            selected: true,
          },
        ]);
      } else {
        const parsed = parseAmountLabel(input.amountLabel);
        const isMassUnit = parsed.unit === "g" || parsed.unit === "ml";
        setIngredients((prev) => [
          ...prev,
          toEditableIngredient({
            id,
            name: input.name,
            amountLabel: input.amountLabel,
            estimatedGrams: isMassUnit ? parsed.value : undefined,
            groundingSource: "manual",
            calories: input.calories,
            protein: input.protein,
            carbs: input.carbs,
            fat: input.fat,
          }),
        ]);
      }
      setIsAddSheetOpen(false);
      showToast(`Đã thêm "${input.name}"`, "info");
    },
    [showToast],
  );

  const handleSaveCreate = useCallback(() => {
    const now = new Date();
    const record: MealRecord = {
      id: `meal-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || "Bữa ăn mới",
      mealSlot,
      loggedAt: initial.loggedAt || now.toISOString(),
      createdAt: now.toISOString(),
      imageUrl: initial.imageUrl,
      confidence: initial.confidence,
      contextTags: initial.contextTags,
      note: note.trim() || undefined,
      visualReasoning: initial.visualReasoning,
      portionMultiplier,
      items: buildMealItemsPayload(ingredients, hiddenItems),
    };
    createMealMutation.mutate(record);
    clearDraft();
    router.push(APP_ROUTES.HOME);
  }, [
    clearDraft,
    createMealMutation,
    hiddenItems,
    ingredients,
    initial.confidence,
    initial.contextTags,
    initial.imageUrl,
    initial.loggedAt,
    initial.visualReasoning,
    mealSlot,
    note,
    portionMultiplier,
    router,
    title,
  ]);

  const handleSaveEdit = useCallback(() => {
    if (!initial.existingMealId) return;
    updateMealMutation.mutate({
      id: initial.existingMealId,
      patch: {
        title: title.trim() || initial.title,
        mealSlot,
        note: note.trim() || undefined,
        portionMultiplier,
        items: buildMealItemsPayload(ingredients, hiddenItems),
      },
    });
    showToast("Đã cập nhật bữa ăn");
    setTimeout(() => {
      router.push(APP_ROUTES.HOME);
    }, 350);
  }, [
    hiddenItems,
    ingredients,
    initial.existingMealId,
    initial.title,
    mealSlot,
    note,
    portionMultiplier,
    router,
    showToast,
    title,
    updateMealMutation,
  ]);

  const handleSavePreset = useCallback(() => {
    const now = new Date();
    const scaledItems: MealIngredientItem[] = buildMealItemsPayload(
      ingredients,
      hiddenItems,
    ).map((item) => ({
      ...item,
      id: `preset-item-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      calories: Math.round(item.calories * portionMultiplier),
      protein: Math.round(item.protein * portionMultiplier),
      carbs: Math.round(item.carbs * portionMultiplier),
      fat: Math.round(item.fat * portionMultiplier),
    }));

    const preset: MealPreset = {
      id: `preset-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || "Món quen mới",
      placeTag: initial.contextTags.includes("Ăn ngoài quán")
        ? "Quán quen"
        : "Tự nấu",
      category: mealSlot === "breakfast" ? "breakfast" : "frequent",
      imageUrl: initial.imageUrl,
      items: scaledItems,
    };

    savePresetMutation.mutate(preset);
    showToast("Đã lưu vào Món quen");
  }, [
    hiddenItems,
    ingredients,
    initial.contextTags,
    initial.imageUrl,
    mealSlot,
    portionMultiplier,
    savePresetMutation,
    showToast,
    title,
  ]);

  const handleRepeatToday = useCallback(() => {
    if (initial.existingMealId && !ENABLE_MOCK_DATA) {
      cloneMealMutation.mutate(initial.existingMealId, {
        onSuccess: () => {
          router.push(APP_ROUTES.HOME);
        },
      });
      return;
    }

    const now = new Date();
    const repeatMeal: MealRecord = {
      id: `meal-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || "Bữa ăn quen",
      mealSlot: inferMealSlotByHour(now.getHours()),
      loggedAt: now.toISOString(),
      createdAt: now.toISOString(),
      imageUrl: initial.imageUrl,
      contextTags: initial.contextTags,
      note: note.trim() || undefined,
      visualReasoning: initial.visualReasoning,
      portionMultiplier,
      items: buildMealItemsPayload(ingredients, hiddenItems).map((item) => ({
        ...item,
        id: `repeat-item-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
      })),
    };

    createMealMutation.mutate(repeatMeal);
    router.push(APP_ROUTES.HOME);
  }, [
    cloneMealMutation,
    createMealMutation,
    hiddenItems,
    ingredients,
    initial.contextTags,
    initial.existingMealId,
    initial.imageUrl,
    initial.visualReasoning,
    note,
    portionMultiplier,
    router,
    title,
  ]);

  const handleConfirmDelete = useCallback(() => {
    if (!initial.existingMealId) return;
    deleteMealMutation.mutate(initial.existingMealId);
    setIsDeleteDialogOpen(false);
    router.push(APP_ROUTES.HOME);
  }, [deleteMealMutation, initial.existingMealId, router]);

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(APP_ROUTES.HOME);
  }, [router]);

  return {
    mode: initial.mode,
    isSavingMeal: createMealMutation.isPending || updateMealMutation.isPending,
    isSavingPreset: savePresetMutation.isPending,
    isRepeatingMeal: cloneMealMutation.isPending,
    isDeletingMeal: deleteMealMutation.isPending,
    imageUrl: initial.imageUrl,
    confidence: initial.confidence,
    title,
    setTitle,
    note,
    setNote,
    mealSlot,
    setMealSlot,
    timeLabel,
    portionMultiplier,
    setPortionMultiplier,
    ingredients,
    hiddenItems,
    totals,
    hiddenTotals,
    isAddSheetOpen,
    setIsAddSheetOpen,
    defaultAddHidden,
    openAddSheet,
    isDeleteDialogOpen,
    setIsDeleteDialogOpen,
    toast,
    toggleHiddenItem,
    updateIngredientAmount,
    updateIngredientName,
    removeIngredient,
    addIngredient,
    handleSaveCreate,
    handleSaveEdit,
    handleSavePreset,
    handleRepeatToday,
    handleConfirmDelete,
    handleBack,
  };
}
