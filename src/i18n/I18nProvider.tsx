import { DirectionProvider } from "@radix-ui/react-direction";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { ar } from "./ar";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  dirOf,
  isLocale,
  type Direction,
  type Locale,
} from "./config";
import { en, type Dictionary } from "./en";

const dictionaries: Record<Locale, Dictionary> = { ar, en };

interface I18nValue {
  locale: Locale;
  dir: Direction;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue>({
  locale: DEFAULT_LOCALE,
  dir: dirOf(DEFAULT_LOCALE),
  t: dictionaries[DEFAULT_LOCALE],
  setLocale: () => {},
});

function persistLocale(locale: Locale) {
  const secure = window.location.protocol === "https:";
  // SameSite=None keeps the preference readable when the app runs inside an embedded preview.
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; ${
    secure ? "SameSite=None; Secure" : "SameSite=Lax"
  }`;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage can be blocked; the cookie still carries the preference.
  }
}

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Fallback for browsers that block the cookie: restore the saved choice after hydration.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(stored)) setLocaleState(stored);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    persistLocale(next);
    setLocaleState(next);
  }, []);

  const value = useMemo<I18nValue>(
    () => ({ locale, dir: dirOf(locale), t: dictionaries[locale], setLocale }),
    [locale, setLocale],
  );

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={value.dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
