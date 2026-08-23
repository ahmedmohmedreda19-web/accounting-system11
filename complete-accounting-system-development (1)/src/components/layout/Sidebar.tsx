"use client";

import React from "react";
import {
  LayoutDashboard,
  Users,
  Truck,
  DollarSign,
  Landmark,
  UserCheck,
  CalendarCheck,
  BarChart3,
  Settings,
  BookOpen,
  Receipt,
  ShoppingCart,
  Package,
} from "lucide-react";
import { canAccess } from "@/lib/permissions";
import { useAppSettings } from "@/lib/appSettings";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  role?: string;
  permissions?: string[];
  appName?: string;
  appTagline?: string;
}

const GROUPS: { key: string; items: { id: string; icon: any }[] }[] = [
  { key: "overview", items: [{ id: "dashboard", icon: LayoutDashboard }] },
  {
    key: "sales",
    items: [
      { id: "customers", icon: Users },
      { id: "invoices", icon: Receipt },
      { id: "suppliers", icon: Truck },
      { id: "purchase-bills", icon: ShoppingCart },
    ],
  },
    {
      key: "finance",
      items: [
        { id: "treasuries", icon: Landmark },
        { id: "inventory", icon: Package },
        { id: "expenses", icon: DollarSign },
        { id: "journal", icon: BookOpen },
      ],
    },
  {
    key: "hr",
    items: [
      { id: "employees", icon: UserCheck },
      { id: "employees-attendance", icon: CalendarCheck },
    ],
  },
  {
    key: "system",
    items: [
      { id: "reports", icon: BarChart3 },
      { id: "settings", icon: Settings },
    ],
  },
];

const GROUP_LABEL: Record<string, { ar: string; en: string }> = {
  overview: { ar: "نظرة عامة", en: "Overview" },
  sales: { ar: "المبيعات والمشتريات", en: "Sales & Purchases" },
  finance: { ar: "المالية والخزينة", en: "Finance & Treasury" },
  hr: { ar: "شؤون الموظفين", en: "Human Resources" },
  system: { ar: "التقارير والإعدادات", en: "Reports & Settings" },
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  role,
  permissions,
  appName,
  appTagline,
}) => {
  const { t, lang } = useAppSettings();
  const displayName = appName?.trim() || t("appName");
  const displayTagline = appTagline?.trim() || t("appTagline");
  const initial = displayName.trim().charAt(0) || (lang === "ar" ? "م" : "S");

  return (
    <aside className="no-print w-64 shrink-0 min-h-screen flex flex-col bg-slate-900 text-slate-300 border-slate-800 shadow-xl ltr:border-r rtl:border-l">
      {/* Brand */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3 bg-slate-950/50">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-blue-900/40 shrink-0">
          {initial}
        </div>
        <div className="min-w-0">
          <span className="font-extrabold text-slate-100 text-base tracking-wide block truncate" title={displayName}>
            {displayName}
          </span>
          <span className="text-[11px] text-blue-400 font-medium block truncate" title={displayTagline}>
            {displayTagline}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {GROUPS.map((group) => {
          const items = group.items.filter((item) => canAccess(role, permissions, item.id));
          if (items.length === 0) return null;
          return (
            <div key={group.key}>
              <div className="px-3 pb-1.5 text-[10px] font-bold text-slate-500 tracking-widest uppercase">
                {GROUP_LABEL[group.key][lang]}
              </div>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150 ${
                        isActive
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                          : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-6 rounded-full transition ${
                          isActive ? "bg-white/80" : "bg-transparent group-hover:bg-slate-600"
                        }`}
                      />
                      <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                      <span className="truncate">{t(`nav.${item.id}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-xs">
        <p className="font-semibold text-slate-400">{t("version")}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">{t("versionNote")}</p>
      </div>
    </aside>
  );
};
