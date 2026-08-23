"use client";

import React from "react";
import {
  PlusCircle,
  Receipt,
  Landmark,
  Building2,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  Languages,
} from "lucide-react";
import { useAppSettings } from "@/lib/appSettings";

interface HeaderProps {
  companyName?: string;
  currencySymbol?: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  currentUser?: { fullName: string; username: string; role: string; title?: string } | null;
  onLogout?: () => void;
  liveEventCount?: number;
  canAccessTab?: (tab: string) => boolean;
}

export const Header: React.FC<HeaderProps> = ({
  companyName,
  currencySymbol = "ج.م",
  setActiveTab,
  onRefresh,
  isLoading,
  currentUser,
  onLogout,
  liveEventCount = 0,
  canAccessTab,
}) => {
  const { t, lang, theme, toggleTheme, toggleLang } = useAppSettings();
  const allowed = (tab: string) => (canAccessTab ? canAccessTab(tab) : true);

  const todayDate = new Date().toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Company */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-800 leading-tight truncate">
              {companyName || t("appName")}
            </h1>
            <p className="text-[11px] text-slate-500 hidden sm:block truncate">{todayDate}</p>
          </div>
        </div>

        {/* Shortcuts */}
        <div className="hidden xl:flex items-center gap-2">
          {allowed("invoices") && (
            <button
              onClick={() => setActiveTab("invoices")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{t("header.newInvoice")}</span>
            </button>
          )}
          {allowed("expenses") && (
            <button
              onClick={() => setActiveTab("expenses")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t("header.newExpense")}</span>
            </button>
          )}
          {allowed("treasuries") && (
            <button
              onClick={() => setActiveTab("treasuries")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-semibold transition"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{t("header.voucher")}</span>
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Language */}
          <button
            onClick={toggleLang}
            title={t("header.lang")}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition font-bold text-xs"
          >
            <Languages className="w-4 h-4" />
            <span>{lang === "ar" ? "EN" : "ع"}</span>
          </button>

          {/* Theme */}
          <button
            onClick={toggleTheme}
            title={t("header.theme")}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isLoading}
              title={t("header.refresh")}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-blue-600" : ""}`} />
            </button>
          )}

          {/* Live status */}
          <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-full border border-slate-200">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {t("header.live")} • {currencySymbol}
            {liveEventCount > 0 && (
              <span className="ms-1 px-1.5 py-0.5 bg-blue-500 text-white text-[10px] font-black rounded-full">
                {liveEventCount}
              </span>
            )}
          </span>

          {currentUser && (
            <div className="flex items-center gap-2 ps-2 border-slate-200 ltr:border-l rtl:border-r">
              <div className="hidden sm:block text-end">
                <p className="text-xs font-extrabold text-slate-800 leading-tight">
                  {currentUser.fullName}
                  {currentUser.title ? ` — ${currentUser.title}` : ""}
                </p>
                <p className="text-[10px] text-slate-500">
                  @{currentUser.username} • {currentUser.role === "admin" ? t("header.admin") : t("header.user")}
                </p>
              </div>
              {onLogout && (
                <button
                  onClick={onLogout}
                  title={t("header.logout")}
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
