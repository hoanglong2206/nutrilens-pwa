export const APP_ROUTES = {
  HOME: "/",
  LOGIN: "/login",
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

export const ADMIN_ROUTES = {
  LOGIN: "/admin/login",
  OVERVIEW: "/admin",
  AI_PROVIDERS: "/admin/ai-providers",
  TOKENS: "/admin/tokens",
  USERS: "/admin/users",
  CATALOG: "/admin/catalog",
} as const;
