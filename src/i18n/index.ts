import { en } from "./messages/en";
import { ar } from "./messages/ar";
import { es } from "./messages/es";
import { fr } from "./messages/fr";
import { tr } from "./messages/tr";
import type { Locale } from "./config";

export const dictionaries = { en, ar, es, fr, tr } as const;

export type Dictionary = typeof en;

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] as unknown as Dictionary;
}

export const STORAGE_KEY = "trackflow.locale";

export { type Locale };
export * from "./config";
