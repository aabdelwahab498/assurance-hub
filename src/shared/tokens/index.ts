/**
 * Design tokens — a typed mirror of the CSS variables in `src/styles.css`.
 * These DO NOT change the visual design; they centralize the values so every
 * module composes the same spacing, radii, motion and sizing scales.
 */

export const spacing = {
  none: "0",
  xs: "0.25rem",
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
  "3xl": "2rem",
  "4xl": "2.5rem",
  section: "1.25rem",
  page: "1.5rem",
} as const;

export const radius = {
  sm: "var(--radius-sm)",
  md: "var(--radius-md)",
  lg: "var(--radius-lg)",
  xl: "var(--radius-xl)",
  "2xl": "var(--radius-2xl)",
  full: "9999px",
} as const;

export const elevation = {
  none: "none",
  panel: "var(--shadow-panel)",
  overlay: "0 24px 48px -24px oklch(0 0 0 / 0.45)",
} as const;

export const shadows = elevation;

export const animation = {
  duration: { instant: 80, fast: 140, normal: 220, slow: 320 },
  easing: {
    standard: "cubic-bezier(0.2, 0, 0, 1)",
    accelerate: "cubic-bezier(0.4, 0, 1, 1)",
    decelerate: "cubic-bezier(0, 0, 0.2, 1)",
  },
} as const;

export const transitions = {
  base: `all ${animation.duration.fast}ms ${animation.easing.standard}`,
  color: `color ${animation.duration.fast}ms ${animation.easing.standard}, background-color ${animation.duration.fast}ms ${animation.easing.standard}`,
  transform: `transform ${animation.duration.normal}ms ${animation.easing.standard}`,
} as const;

/** Typography scale expressed as Tailwind class fragments used across the app. */
export const typography = {
  pageTitle: "text-xl font-semibold tracking-tight",
  sectionTitle: "text-sm font-semibold text-foreground",
  cardTitle: "text-sm font-medium",
  body: "text-sm",
  caption: "text-xs text-muted-foreground",
  metric: "text-2xl font-semibold tabular-nums",
  mono: "font-mono text-xs",
  overline: "text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground",
} as const;

export const componentSizes = {
  control: { sm: "h-8", md: "h-9", lg: "h-10" },
  icon: { xs: "size-3.5", sm: "size-4", md: "size-5", lg: "size-6" },
  row: { compact: "h-9", comfortable: "h-12" },
  sidebarWidth: 248,
  sidebarCollapsedWidth: 56,
  topbarHeight: 56,
  inspectorWidth: 380,
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;
export type Breakpoint = keyof typeof breakpoints;

export const zIndex = {
  base: 0,
  sticky: 20,
  drawer: 40,
  overlay: 50,
  toast: 60,
} as const;

export const designTokens = {
  spacing,
  radius,
  elevation,
  shadows,
  animation,
  transitions,
  typography,
  componentSizes,
  breakpoints,
  zIndex,
} as const;
