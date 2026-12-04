export const LOCALES = ["en", "ar", "es", "fr", "tr"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_META: Record<Locale, { label: string; dir: "rtl" | "ltr"; flag: string }> = {
  en: { label: "English", dir: "ltr", flag: "EN" },
  ar: { label: "العربية", dir: "rtl", flag: "AR" },
  es: { label: "Español", dir: "ltr", flag: "ES" },
  fr: { label: "Français", dir: "ltr", flag: "FR" },
  tr: { label: "Türkçe", dir: "ltr", flag: "TR" },
};

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): "rtl" | "ltr" {
  return LOCALE_META[locale].dir;
}
