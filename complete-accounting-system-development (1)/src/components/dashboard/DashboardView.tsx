"use client";

import React from "react";
import { fmt } from "@/lib/format";
import {
  Landmark,
  Users,
  Truck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  AlertTriangle,
  Receipt,
  PlusCircle,
  FileCheck2,
  PieChart as PieIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";

interface DashboardProps {
  data: any;
  currencySymbol?: string;
  setActiveTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardProps> = ({
  data,
  currencySymbol = "ج.م",
  setActiveTab,
}) => {
  if (!data) return null;

  const {
    totalLiquidity = 0,
    totalReceivables = 0,
    totalPayables = 0,
    totalSales = 0,
    totalCollectedSales = 0,
    totalPurchases = 0,
    totalExpenses = 0,
    totalPayrollsPaid = 0,
    netProfit = 0,
    treasuriesCount = 0,
    customersCount = 0,
    suppliersCount = 0,
    recentTx = [],
    expenseByCategory = [],
    chartData = [],
    unpaidInvoicesCount = 0,
  } = data;

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

  return (
    <div className="space-y-6">
      {/* Top Welcome / Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold rounded-full">
            الملخص التنفيذي والمالي
          </span>
          <h2 className="text-xl sm:text-2xl font-black mt-2 text-slate-100">
            أهلاً بك في نظام الحسابات والمالية المتكامل
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            تابع حركة الخزينة، المبيعات، المشتريات، المصاريف، والموظفين برؤية واضحة ومباشرة.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("treasuries")}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-md transition"
          >
            <Landmark className="w-4 h-4" />
            <span>عرض الخزائن ({treasuriesCount})</span>
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl font-bold text-xs transition"
          >
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>التقارير المالية</span>
          </button>
          <PrintButton
            tone="blue"
            label="طباعة الملخص التنفيذي"
            options={{
              title: "الملخص التنفيذي والمالي",
              subtitle: "مؤشرات الأداء الرئيسية للسيولة والمبيعات والمصاريف والأرباح",
              meta: [
                { label: "عدد الخزائن", value: String(treasuriesCount) },
                { label: "عدد العملاء", value: String(customersCount) },
                { label: "عدد الموردين", value: String(suppliersCount) },
                { label: "فواتير غير مسددة", value: String(unpaidInvoicesCount) },
              ],
              columns: [
                { header: "البند المالي", render: (r) => r.k },
                { header: "القيمة", align: "left", render: (r) => num(r.v) },
              ],
              rows: [
                { k: "إجمالي السيولة النقدية (الخزائن والبنوك)", v: totalLiquidity },
                { k: "مستحقات عند العملاء (ذمم مدينة)", v: totalReceivables },
                { k: "ديون والتزامات الموردين (ذمم دائنة)", v: totalPayables },
                { k: "إجمالي المبيعات", v: totalSales },
                { k: "المحصّل من المبيعات", v: totalCollectedSales },
                { k: "إجمالي المشتريات", v: totalPurchases },
                { k: "إجمالي المصاريف والتكاليف", v: totalExpenses },
                { k: "الرواتب المصروحة", v: totalPayrollsPaid },
                { k: "صافي الأرباح", v: netProfit },
              ],
              summary: [
                { label: "صافي الأرباح", value: num(netProfit), highlight: true },
                { label: "إجمالي السيولة", value: num(totalLiquidity), tone: "credit" },
              ],
            }}
          />
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Liquidity */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">إجمالي السيولة النقدية</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {totalLiquidity.toLocaleString("ar-EG", { minimumFractionDigits: 2 })}
            <span className="text-xs font-medium text-slate-500 mr-1.5">{currencySymbol}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
            <span className="text-emerald-600 font-bold">في الخزائن والبنوك</span>
          </p>
        </div>

        {/* Card 2: Receivables (Customers) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">مستحقات عند العملاء</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {totalReceivables.toLocaleString("ar-EG", { minimumFractionDigits: 2 })}
            <span className="text-xs font-medium text-slate-500 mr-1.5">{currencySymbol}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
            <span className="text-amber-600 font-bold">{unpaidInvoicesCount} فواتير آفتراء سداد</span>
          </p>
        </div>

        {/* Card 3: Payables (Suppliers) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">ديون والتزامات الموردين</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {totalPayables.toLocaleString("ar-EG", { minimumFractionDigits: 2 })}
            <span className="text-xs font-medium text-slate-500 mr-1.5">{currencySymbol}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">مستحقة للموردين ({suppliersCount} مورد)</p>
        </div>

        {/* Card 4: Net Profit */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">صافي الأرباح النشطة</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className={`text-2xl font-black ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {netProfit.toLocaleString("ar-EG", { minimumFractionDigits: 2 })}
            <span className="text-xs font-medium text-slate-500 mr-1.5">{currencySymbol}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            المبيعات الإجمالية: {fmt(totalSales)} {currencySymbol}
          </p>
        </div>
      </div>

      {/* Visual Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expense Bar Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">مقارنة المبيعات والمصاريف الشهري</h3>
              <p className="text-xs text-slate-500">معدل الدخل والمنصرفات بالفترة الأخيرة</p>
            </div>
            <span className="px-2.5 py-1 bg-slate-100 text-slate-600 font-bold text-xs rounded-lg">
              رسم بياني
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${Number(val).toLocaleString()} ${currencySymbol}`, ""]}
                  contentStyle={{ backgroundColor: "#1e293b", borderRadius: "12px", color: "#fff" }}
                />
                <Bar dataKey="sales" name="المبيعات" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="المصاريف" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Pie Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">توزيع المصاريف بالتصنيف</h3>
              <p className="text-xs text-slate-500">نسبة استهلاك الميزانيات المعتمدة</p>
            </div>
            <PieIcon className="w-5 h-5 text-slate-400" />
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseByCategory}
                  dataKey="spent"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={65}
                  innerRadius={35}
                >
                  {expenseByCategory.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => `${Number(val).toLocaleString()} ${currencySymbol}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {expenseByCategory.map((cat: any, idx: number) => (
              <div key={cat.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="font-medium text-slate-700">{cat.name}</span>
                </div>
                <span className="font-bold text-slate-900">{fmt(cat.spent)} {currencySymbol}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Ledger Stream */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">آخر حركات الخزينة والحسابات</h3>
            <p className="text-xs text-slate-500">سجل الإيداعات والمقبوضات والمصروفات المباشرة</p>
          </div>
          <button
            onClick={() => setActiveTab("treasuries")}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 transition"
          >
            عرض سجل الخزينة الكامل ←
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {recentTx.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">لا توجد حركات مسجلة مؤخراً</div>
          ) : (
            recentTx.map((tx: any) => {
              const isDeposit = tx.type === "deposit" || tx.type === "transfer_in";
              return (
                <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isDeposit ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {isDeposit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{tx.description}</p>
                      <p className="text-xs text-slate-500">
                        {tx.treasuryName} • {tx.date} • <span className="font-mono text-slate-400">{tx.txNumber}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left">
                    <span
                      className={`text-sm font-black ${
                        isDeposit ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {isDeposit ? "+" : "-"} {parseFloat(tx.amount).toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                    </span>
                    <p className="text-[11px] text-slate-400">
                      الرصيد بعد الحركة: {fmt(parseFloat(tx.balanceAfter))} {currencySymbol}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
