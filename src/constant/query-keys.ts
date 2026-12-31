export const QUERY_KEYS = {
  all: ["nutrilens"] as const,
  profile: {
    all: () => [...QUERY_KEYS.all, "profile"] as const,
    detail: () => [...QUERY_KEYS.profile.all(), "detail"] as const,
  },
  meals: {
    all: () => [...QUERY_KEYS.all, "meals"] as const,
    byDate: (dateIso: string) =>
      [...QUERY_KEYS.meals.all(), "by-date", dateIso] as const,
    detail: (id: string) => [...QUERY_KEYS.meals.all(), "detail", id] as const,
    favorites: () => [...QUERY_KEYS.meals.all(), "favorites"] as const,
  },
  presets: {
    all: () => [...QUERY_KEYS.all, "presets"] as const,
  },
  weight: {
    all: () => [...QUERY_KEYS.all, "weight"] as const,
  },
  trends: {
    all: () => [...QUERY_KEYS.all, "trends"] as const,
    byRange: (range: "7d" | "30d" | "90d") =>
      [...QUERY_KEYS.trends.all(), "range", range] as const,
  },
} as const;
