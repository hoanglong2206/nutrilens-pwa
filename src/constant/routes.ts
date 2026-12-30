export const APP_ROUTES = {
  HOME: "/",
  ONBOARDING: "/onboarding",
  JOURNAL: "/journal",
  SCAN: "/scan",
  MEALS: "/meals",
  mealDetail: (id: string) => `/meals/${encodeURIComponent(id)}`,
  TRENDS: "/trends",
  PROFILE: "/profile",
} as const;

export const DEV_ROUTES = {
  UI_KIT: "/dev/ui-kit",
} as const;
