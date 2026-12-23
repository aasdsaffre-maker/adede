export type Locale = "ar" | "en";
export type Direction = "rtl" | "ltr";

export const LOCALES: readonly Locale[] = ["ar", "en"];
export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "jarvis_locale";
export const LOCALE_STORAGE_KEY = "jarvis.locale";

export function isLocale(value: unknown): value is Locale {
  return value === "ar" || value === "en";
}

export function dirOf(locale: Locale): Direction {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Reads the saved language from a Cookie header / document.cookie string. */
export function parseLocaleCookie(cookie: string | null | undefined): Locale {
  if (!cookie) return DEFAULT_LOCALE;
  for (const part of cookie.split(";")) {
    const [rawName, rawValue] = part.split("=");
    if (rawName?.trim() === LOCALE_COOKIE) {
      const value = rawValue?.trim();
      if (isLocale(value)) return value;
    }
  }
  return DEFAULT_LOCALE;
}

/** Locale tag for Intl formatting. Arabic keeps Latin digits to match the HUD numerals. */
export function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-u-nu-latn" : "en-GB";
}

export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}
