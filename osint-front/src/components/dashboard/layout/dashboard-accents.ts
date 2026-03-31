export const dashboardSectionAccents = [
  "violet",
  "emerald",
  "amber",
  "sky",
  "rose",
  "fuchsia",
] as const

export type DashboardSectionAccent = (typeof dashboardSectionAccents)[number]
