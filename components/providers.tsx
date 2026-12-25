"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { translate, type Lang, type TKey } from "@/lib/i18n";

type Theme = "light" | "dark";
type FontScale = "s" | "m" | "l";

interface LangApi {
  lang: Lang;
  setLang: (l: Lang) => void;
}
interface ThemeApi {
  theme: Theme;
  toggle: () => void;
}
interface FontApi {
  scale: FontScale;
  cycle: () => void;
}

const LangCtx = createContext<LangApi>({ lang: "ru", setLang: () => {} });
const ThemeCtx = createContext<ThemeApi>({ theme: "light", toggle: () => {} });
const FontCtx = createContext<FontApi>({ scale: "m", cycle: () => {} });

export function useLang(): LangApi {
  return useContext(LangCtx);
}
export function useT() {
  const { lang } = useLang();
  return useCallback(
    (key: TKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang]
  );
}
export function useTheme(): ThemeApi {
  return useContext(ThemeCtx);
}
export function useFontScale(): FontApi {
  return useContext(FontCtx);
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ru");
  const [theme, setTheme] = useState<Theme>("light");
  const [scale, setScale] = useState<FontScale>("m");

  useEffect(() => {
    try {
      const l = localStorage.getItem("lang");
      if (l === "ru" || l === "en") setLang(l);
      const t = localStorage.getItem("theme");
      if (t === "light" || t === "dark") setTheme(t);
      const f = localStorage.getItem("fontscale");
      if (f === "s" || f === "m" || f === "l") setScale(f);
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "ru";
    try {
      localStorage.setItem("lang", lang);
    } catch {}
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.fontscale = scale;
    try {
      localStorage.setItem("fontscale", scale);
    } catch {}
  }, [scale]);

  const langApi: LangApi = { lang, setLang };
  const themeApi: ThemeApi = {
    theme,
    toggle: () => setTheme((t) => (t === "light" ? "dark" : "light")),
  };
  const fontApi: FontApi = {
    scale,
    cycle: () => setScale((s) => (s === "s" ? "m" : s === "m" ? "l" : "s")),
  };

  return (
    <LangCtx.Provider value={langApi}>
      <ThemeCtx.Provider value={themeApi}>
        <FontCtx.Provider value={fontApi}>{children}</FontCtx.Provider>
      </ThemeCtx.Provider>
    </LangCtx.Provider>
  );
}
