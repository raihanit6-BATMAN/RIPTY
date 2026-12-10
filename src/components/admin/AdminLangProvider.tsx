"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  translateAdmin,
  type AdminDictKey,
  type AdminLang,
} from "@/src/lib/adminI18n";

const STORAGE_KEY = "dreevv_admin_lang";
const EVENT_NAME = "dreevv-admin-lang-change";

function readClientLang(): AdminLang {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "bn" || saved === "en") return saved;
  } catch {
    // Ignore storage errors
  }
  return "en";
}

function subscribeLang(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", handler);
  };
}

function getServerLang(): AdminLang {
  return "en";
}

interface AdminLangContextValue {
  lang: AdminLang;
  setLang: (next: AdminLang) => void;
  t: (key: AdminDictKey) => string;
}

const AdminLangContext = createContext<AdminLangContextValue>({
  lang: "en",
  setLang: () => {},
  t: (key) => translateAdmin("en", key),
});

export function AdminLangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(
    subscribeLang,
    readClientLang,
    getServerLang
  );

  const setLang = useCallback((next: AdminLang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${STORAGE_KEY}=${next}; path=/admin; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: AdminDictKey) => translateAdmin(lang, key),
    [lang]
  );

  return (
    <AdminLangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </AdminLangContext.Provider>
  );
}

export function useAdminLang() {
  return useContext(AdminLangContext);
}
