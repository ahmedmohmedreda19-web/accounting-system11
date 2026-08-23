"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type Lang = "ar" | "en";

type Dict = Record<string, { ar: string; en: string }>;

export const DICT: Dict = {
  // Brand / shell
  appName: { ar: "المُحاسِب الذكي", en: "Smart Accountant" },
  appTagline: { ar: "البرنامج المالي المتكامل", en: "Integrated Finance Suite" },
  mainMenu: { ar: "القائمة الرئيسية", en: "Main Menu" },
  version: { ar: "إصدار المحاسبة V2.5 Pro", en: "Accounting V2.5 Pro" },
  versionNote: { ar: "يدعم الضريبة والقوائم المزدوجة", en: "VAT & double-entry ready" },

  // Nav
  "nav.dashboard": { ar: "لوحة التحكم الرئيسية", en: "Dashboard" },
  "nav.customers": { ar: "العملاء والمبيعات", en: "Customers & Sales" },
  "nav.suppliers": { ar: "الموردين والمشتريات", en: "Suppliers & Purchases" },
  "nav.expenses": { ar: "التكاليف والمصاريف", en: "Costs & Expenses" },
  "nav.treasuries": { ar: "الخزينة والحسابات البنكية", en: "Treasury & Banks" },
  "nav.inventory": { ar: "المخزن والأصول", en: "Inventory & Assets" },
  "nav.employees": { ar: "الموظفين والأجور والسُلف", en: "Employees & Payroll" },
  "nav.employees-attendance": { ar: "الحضور والإضافيات والإجازات", en: "Attendance & Leaves" },
  "nav.journal": { ar: "قيود اليومية العامة", en: "General Journal" },
  "nav.reports": { ar: "التقارير والقوائم المالية", en: "Financial Reports" },
  "nav.settings": { ar: "إعدادات الشركة والمنظومة", en: "Company Settings" },
  "nav.invoices": { ar: "فواتير المبيعات", en: "Sales Invoices" },
  "nav.purchase-bills": { ar: "فواتير المشتريات", en: "Purchase Bills" },

  // Header
  "header.newInvoice": { ar: "فاتورة مبيعات", en: "Sales Invoice" },
  "header.newExpense": { ar: "تسجيل مصروف", en: "Add Expense" },
  "header.voucher": { ar: "سند قبض / صرف", en: "Receipt / Payment" },
  "header.refresh": { ar: "تحديث البيانات", en: "Refresh data" },
  "header.live": { ar: "بث مباشر", en: "Live" },
  "header.connected": { ar: "متصل", en: "Connected" },
  "header.logout": { ar: "تسجيل الخروج", en: "Sign out" },
  "header.admin": { ar: "مدير النظام", en: "Administrator" },
  "header.user": { ar: "مستخدم", en: "User" },
  "header.theme": { ar: "تبديل المظهر", en: "Toggle theme" },
  "header.lang": { ar: "تغيير اللغة", en: "Change language" },
  "header.light": { ar: "فاتح", en: "Light" },
  "header.dark": { ar: "غامق", en: "Dark" },

  // Login
  "login.title": { ar: "تسجيل الدخول", en: "Sign in" },
  "login.subtitle": { ar: "أدخل بيانات حسابك للوصول إلى النظام", en: "Enter your credentials to continue" },
  "login.username": { ar: "اسم المستخدم", en: "Username" },
  "login.password": { ar: "كلمة المرور", en: "Password" },
  "login.submit": { ar: "دخول إلى النظام", en: "Sign in" },
  "login.checking": { ar: "جاري التحقق...", en: "Checking..." },
  "login.note": {
    ar: "كل مستخدم يسجّل دخوله باسمه وكلمة مروره، بصلاحيات محددة من قِبل مدير النظام.",
    en: "Each user signs in with their own credentials and permissions set by the administrator.",
  },
  "login.footer": { ar: "جلسة آمنة لكل مستخدم • النسخة الاحترافية", en: "Secure per-user session • Professional edition" },

  // Common
  "common.loading": { ar: "جاري تحميل بيانات النظام...", en: "Loading system data..." },
  "common.noPermission": { ar: "لا تملك أي صلاحيات بعد", en: "No permissions assigned yet" },
  "common.noPermissionBody": {
    ar: "لم يمنحك مدير النظام أي أقسام للعرض بعد. تواصل معه ليمنحك الصلاحيات المناسبة.",
    en: "The administrator has not granted you access to any section yet. Please contact them.",
  },
};

type Ctx = {
  theme: ThemeMode;
  lang: Lang;
  dir: "rtl" | "ltr";
  toggleTheme: () => void;
  toggleLang: () => void;
  setTheme: (t: ThemeMode) => void;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
};

const AppSettingsContext = createContext<Ctx | null>(null);

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [lang, setLangState] = useState<Lang>("ar");

  // load saved preferences
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("app_theme") as ThemeMode | null;
      const savedLang = localStorage.getItem("app_lang") as Lang | null;
      if (savedTheme === "dark" || savedTheme === "light") setThemeState(savedTheme);
      if (savedLang === "ar" || savedLang === "en") setLangState(savedLang);
    } catch {
      /* ignore */
    }
  }, []);

  // apply to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("app_theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("lang", lang);
    root.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    try {
      localStorage.setItem("app_lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const value: Ctx = {
    theme,
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    setTheme: setThemeState,
    setLang: setLangState,
    toggleTheme: () => setThemeState((p) => (p === "dark" ? "light" : "dark")),
    toggleLang: () => setLangState((p) => (p === "ar" ? "en" : "ar")),
    t: (key: string) => DICT[key]?.[lang] ?? key,
  };

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings(): Ctx {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    // safe fallback (e.g. during SSR of a non-wrapped component)
    return {
      theme: "light",
      lang: "ar",
      dir: "rtl",
      setTheme: () => {},
      setLang: () => {},
      toggleTheme: () => {},
      toggleLang: () => {},
      t: (k: string) => DICT[k]?.ar ?? k,
    };
  }
  return ctx;
}
