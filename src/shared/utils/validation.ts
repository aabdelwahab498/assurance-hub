/** Generic validation helpers used alongside the Zod schemas in shared/validators. */

export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  projectKey: /^[A-Z][A-Z0-9]{1,9}$/,
  semver: /^\d+\.\d+\.\d+(?:-[\w.]+)?$/,
  cron: /^(\S+\s+){4}\S+$/,
  url: /^https?:\/\/\S+$/i,
} as const;

export const isEmail = (value: string) => patterns.email.test(value);
export const isSlug = (value: string) => patterns.slug.test(value);
export const isProjectKey = (value: string) => patterns.projectKey.test(value);
export const isUrl = (value: string) => patterns.url.test(value);
export const isCron = (value: string) => patterns.cron.test(value);
export const isNotEmpty = (value: string | undefined | null) => !!value && value.trim().length > 0;

export function inRange(value: number, min: number, max: number) {
  return value >= min && value <= max;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface FieldError {
  field: string;
  message: string;
}

export function firstErrorFor(errors: FieldError[], field: string) {
  return errors.find((e) => e.field === field)?.message;
}
