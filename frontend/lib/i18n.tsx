"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LOCALE_COOKIE, isLocale, writeLocale, type Locale } from "./locale";

export type { Locale } from "./locale";

/** Flat dot-keyed dictionaries. Indonesian is the source and the default; every key exists in both languages. */
export type Dict = Record<string, string>;
/** One dictionary per language. This module holds none: each provider set brings the dictionaries its pages need
 *  (components/AppProviders.tsx every one, components/share/ShareProviders.tsx the share page's), so a page never
 *  downloads words it cannot show. Words live in lib/i18n-*.ts. */
export type DictSet = Record<Locale, Dict>;

export const LOCALE_LABELS: Record<Locale, string> = { en: "EN", id: "ID" };

interface I18nValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function interpolate(str: string, vars?: Record<string, string | number>) {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** `initialLocale` is what the server rendered <html lang> with (app/layout.tsx), so the first client render matches. */
export function I18nProvider({ initialLocale, dicts, children }: { initialLocale: Locale; dicts: DictSet; children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // A choice made before the cookie existed lives only in localStorage: adopt it once and give the server the cookie.
  // Pages with a fixed language ("/", "/en", the blog) keep theirs.
  useEffect(() => {
    if (document.cookie.includes(`${LOCALE_COOKIE}=`) || /^\/(en)?$|^\/blog(\/|$)/.test(window.location.pathname)) return;
    try {
      const saved = window.localStorage.getItem(LOCALE_COOKIE);
      if (!isLocale(saved)) return;
      writeLocale(saved);
      setLocaleState(saved);
    } catch {
      /* storage blocked */
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    writeLocale(l);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => interpolate(dicts[locale][key] ?? dicts.en[key] ?? key, vars),
    [locale, dicts]
  );
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** More words for one part of a page, loaded with that part's code (e.g. the kinship words of the share page's
 *  panel). Inside, `useI18n` reads these first, then the provider above. */
export function I18nExtend({ dicts, children }: { dicts: DictSet; children: React.ReactNode }) {
  const parent = useI18n();
  const { locale, setLocale } = parent;
  const up = parent.t;
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const own = dicts[locale][key];
      if (own != null) return interpolate(own, vars);
      const said = up(key, vars);
      return said === key && dicts.en[key] != null ? interpolate(dicts.en[key], vars) : said;
    },
    [dicts, locale, up]
  );
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Outside every provider (a test, a page that failed before its providers): the key itself, never a crash.
    return { locale: "id", setLocale: () => {}, t: (key, vars) => interpolate(key, vars) };
  }
  return ctx;
}
