"use client";

import React, { useState, useEffect } from "react";
import { BarChart3, Scale, Printer } from "lucide-react";
import { requestPreview } from "@/lib/printPreview";
import { num } from "@/lib/printTable";
import { fmt } from "@/lib/format";

interface ReportsViewProps {
  currencySymbol?: string;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ currencySymbol = "ج.م" }) => {
  const [reportType, setReportType] = useState<"income" | "balance_sheet" | "trial" | "cash_flow">("income");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReport(reportType);
  }, [reportType]);

  const fetchReport = async (type: string) => {
    setLoading(true);
    let endpoint = "/api/reports/income-statement";
    if (type === "balance_sheet") endpoint = "/api/reports/balance-sheet";
    if (type === "trial") endpoint = "/api/reports/trial-balance";
    if (type === "cash_flow") endpoint = "/api/reports/cash-flow";

    try {
      const res = await fetch(endpoint);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintChartOfAccounts = () => {
    if (!data?.groups) {
      window.print();
      return;
    }

    // Flatten groups into compact printable rows (group headers + accounts + subtotals)
    const rows: any[] = [];
    for (const g of data.groups) {
      rows.push({
        kind: "group",
        code: "",
        name: g.name,
        source: "",
        debit: "",
        credit: "",
        balance: "",
      });
      for (const a of g.accounts || []) {
        rows.push({
          kind: "account",
          code: a.code,
          name: a.name,
          source: a.source || "",
          debit: a.debit > 0 ? num(a.debit) : "—",
          credit: a.credit > 0 ? num(a.credit) : "—",
          balance: `${num(Math.abs(a.balance))} ${a.balance >= 0 ? "مدين" : "دائن"}`,
        });
      }
      rows.push({
        kind: "subtotal",
        code: "",
        name: `إجمالي ${g.name}`,
        source: "",
        debit: g.subtotalDebit > 0 ? num(g.subtotalDebit) : "—",
        credit: g.subtotalCredit > 0 ? num(g.subtotalCredit) : "—",
        balance: "",
      });
    }

    requestPreview({
      title: "شجرة الحسابات وميزان المراجعة",
      subtitle: "صفحة واحدة — ملخص أرصدة كل الأقسام",
      orientation: "portrait",
      compact: true,
      hideSignatures: true,
      meta: [
        {
          label: "حالة الميزان",
          value: data.balanced ? "متوازن ✓" : "غير متوازن",
        },
        {
          label: "إجمالي المدين",
          value: `${num(data.totalDebit)} ${currencySymbol}`,
        },
        {
          label: "إجمالي الدائن",
          value: `${num(data.totalCredit)} ${currencySymbol}`,
        },
        {
          label: "صافي الدخل",
          value: `${num(data.netIncome)} ${currencySymbol}`,
        },
      ],
      columns: [
        {
          header: "الكود",
          align: "center",
          render: (r) =>
            r.kind === "group"
              ? ""
              : r.kind === "subtotal"
              ? ""
              : `<b>${r.code}</b>`,
        },
        {
          header: "الحساب / المجموعة",
          render: (r) =>
            r.kind === "group"
              ? `<b style="font-size:11px">${r.name}</b>`
              : r.kind === "subtotal"
              ? `<span style="color:#475569">${r.name}</span>`
              : r.name,
        },
        {
          header: "المصدر",
          render: (r) => (r.kind === "account" ? `<span style="font-size:9px;color:#64748b">${r.source}</span>` : ""),
        },
        {
          header: "مدين",
          align: "left",
          render: (r) =>
            r.kind === "group"
              ? ""
              : r.kind === "subtotal"
              ? `<b>${r.debit}</b>`
              : r.debit,
        },
        {
          header: "دائن",
          align: "left",
          render: (r) =>
            r.kind === "group"
              ? ""
              : r.kind === "subtotal"
              ? `<b>${r.credit}</b>`
              : r.credit,
        },
        {
          header: "الرصيد",
          align: "left",
          render: (r) => (r.kind === "account" ? `<b>${r.balance}</b>` : ""),
        },
      ],
      rows,
      summary: [
        { label: "إجمالي المدين", value: num(data.totalDebit), tone: "credit" },
        { label: "إجمالي الدائن", value: num(data.totalCredit), tone: "debit" },
        {
          label: data.balanced ? "الميزان متوازن" : "الميزان غير متوازن",
          value: data.balanced ? "✓" : "×",
          highlight: true,
        },
        { label: "صافي الدخل", value: num(data.netIncome), highlight: true },
      ],
      footerNote:
        "تُستمد الأرقام من: الخزينة، العملاء، الموردين، السلف، العهد، المبيعات، المشتريات، المصاريف، والرواتب. الإجازات الرسمية والسنوية داخل الرصيد لا تؤثر على الأرصدة.",
    });
  };

  const handlePrint = () => {
    if (reportType === "trial") {
      handlePrintChartOfAccounts();
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            <span>التقارير المكتملة والقوائم المالية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            قائمة الدخل، الميزانية العمومية، شجرة الحسابات وميزان المراجعة، والتدفقات النقدية
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              onClick={() => setReportType("income")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                reportType === "income" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              قائمة الدخل (P&L)
            </button>
            <button
              onClick={() => setReportType("balance_sheet")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                reportType === "balance_sheet" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              الميزانية العمومية
            </button>
            <button
              onClick={() => setReportType("trial")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                reportType === "trial" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              شجرة الحسابات وميزان المراجعة
            </button>
            <button
              onClick={() => setReportType("cash_flow")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                reportType === "cash_flow" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              التدفقات النقدية
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="طباعة التقرير"
          >
            <Printer className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* REPORT CONTENT */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          جاري تجهيز وحساب القائمة المالية...
        </div>
      ) : !data ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          لا توجد بيانات متاحة لهذا التقرير
        </div>
      ) : (
        <div className="browser-print-document report-print-area print-document bg-white p-8 rounded-2xl border border-slate-200/80 shadow-xs text-xs space-y-6">
          {/* Report Title Banner */}
          <div className="border-b pb-4 text-center">
            <h1 className="text-xl font-black text-slate-900">
              {reportType === "income" && "قائمة الدخل - بيان الأرباح والخسائر"}
              {reportType === "balance_sheet" && "الميزانية العمومية (قائمة المركز المالي)"}
              {reportType === "trial" && "شجرة الحسابات وميزان المراجعة (تستمع من كل الأقسام)"}
              {reportType === "cash_flow" && "تقرير وقائمة التدفقات النقدية التشغيلية"}
            </h1>
            <p className="text-slate-500 mt-1">تاريخ الإصدار: {new Date().toLocaleDateString("ar-EG")}</p>
          </div>

          {/* 1. INCOME STATEMENT */}
          {reportType === "income" && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="bg-slate-50 p-4 rounded-xl space-y-2">
                <div className="flex justify-between font-bold text-sm text-slate-900 border-b pb-2">
                  <span>إجمالي المبيعات والإيرادات</span>
                  <span>{data.totalSales?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-slate-600 pr-4">
                  <span>خصم المبيعات والمرتجعات</span>
                  <span>- {data.totalSalesReturns?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-extrabold text-blue-700 bg-blue-50/50 p-2 rounded">
                  <span>صافي المبيعات (Net Revenue)</span>
                  <span>{data.netSales?.toLocaleString()} {currencySymbol}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl space-y-2">
                <div className="flex justify-between font-bold text-sm text-slate-900 border-b pb-2">
                  <span>تكلفة البضاعة المباعة والخدمات المباشرة</span>
                  <span>{data.totalCostOfGoodsSold?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-slate-600 pr-4">
                  <span>المشتريات والتوريدات</span>
                  <span>{data.netPurchases?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-slate-600 pr-4">
                  <span>التكاليف المباشرة المصاحبة</span>
                  <span>{data.directExpenses?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-extrabold text-emerald-700 bg-emerald-50/50 p-2 rounded">
                  <span>مجمل الربح (Gross Profit)</span>
                  <span>{data.grossProfit?.toLocaleString()} {currencySymbol}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl space-y-2">
                <div className="flex justify-between font-bold text-sm text-slate-900 border-b pb-2">
                  <span>المصاريف التشغيلية والإدارية والأجور</span>
                  <span>{data.totalOperatingCosts?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-slate-600 pr-4">
                  <span>المصاريف العامة والعمومية</span>
                  <span>{data.operatingExpenses?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-slate-600 pr-4">
                  <span>أجور ومرتبات الموظفين</span>
                  <span>{data.totalSalaries?.toLocaleString()} {currencySymbol}</span>
                </div>
              </div>

              <div className={`p-5 rounded-2xl flex justify-between items-center font-black text-base text-white ${
                data.netProfit >= 0 ? "bg-emerald-600 shadow-lg shadow-emerald-500/20" : "bg-rose-600 shadow-lg shadow-rose-500/20"
              }`}>
                <span>صافي الأرباح النهائـي (Net Income):</span>
                <span className="text-xl font-mono">{data.netProfit?.toLocaleString()} {currencySymbol}</span>
              </div>
            </div>
          )}

          {/* 2. BALANCE SHEET */}
          {reportType === "balance_sheet" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Assets Side */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <h3 className="font-extrabold text-sm text-blue-900 border-b pb-2">الأصول (Assets)</h3>
                <div className="flex justify-between font-semibold">
                  <span>النقدية وما في حكمها (الخزائن والبنوك)</span>
                  <span className="font-bold">{data.assets?.cashAndBanks?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>الذمم المدينة (مستحقات العملاء)</span>
                  <span className="font-bold">{data.assets?.accountsReceivable?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-extrabold text-blue-700 pt-4 border-t text-sm">
                  <span>مجموع الأصول:</span>
                  <span>{data.assets?.totalAssets?.toLocaleString()} {currencySymbol}</span>
                </div>
              </div>

              {/* Liabilities & Equity Side */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <h3 className="font-extrabold text-sm text-rose-900 border-b pb-2">الالتزامات وحقوق الملكية</h3>
                <div className="flex justify-between font-semibold text-rose-700">
                  <span>الذمم الدائنة (التزامات الموردين)</span>
                  <span className="font-bold">{data.liabilities?.accountsPayable?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>رأس المال الأصلي والافتتاحي</span>
                  <span className="font-bold">{data.equity?.initialCapital?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>الأرباح المرحلة / المحتجزة</span>
                  <span className="font-bold">{data.equity?.retainedEarnings?.toLocaleString()} {currencySymbol}</span>
                </div>
                <div className="flex justify-between font-extrabold text-slate-900 pt-4 border-t text-sm">
                  <span>مجموع الالتزامات وحقوق الملكية:</span>
                  <span>{(data.liabilities?.totalLiabilities + data.equity?.totalEquity)?.toLocaleString()} {currencySymbol}</span>
                </div>
              </div>
            </div>
          )}

          {/* 3. TRIAL BALANCE */}
          {reportType === "trial" && (
            <div className="space-y-4">
              {/* Balanced status banner */}
              <div
                className={`flex items-center justify-between rounded-2xl border p-4 ${
                  data.balanced
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Scale className="w-6 h-6" />
                  <div>
                    <p className="font-extrabold text-sm">
                      {data.balanced ? "الميزان متوازن" : "الميزان غير متوازن"}
                    </p>
                    <p className="text-[11px] opacity-80">
                      إجمالي المدين = إجمالي الدائن = {data.totalDebit?.toLocaleString()} {currencySymbol}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold">
                  صافي الدخل: {data.netIncome?.toLocaleString()} {currencySymbol}
                </span>
              </div>

              {/* Account tree */}
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white font-bold">
                      <th className="p-3">رقم الحساب</th>
                      <th className="p-3">اسم الحساب</th>
                      <th className="p-3">المصدر (القسم)</th>
                      <th className="p-3 text-emerald-400">مدين</th>
                      <th className="p-3 text-rose-400">دائن</th>
                      <th className="p-3">الرصيد</th>
                    </tr>
                  </thead>
                  <tbody className="font-medium">
                    {data.groups?.map((g: any) => (
                      <GroupRows key={g.key} group={g} currencySymbol={currencySymbol} />
                    ))}
                    <tr className="bg-slate-100 font-black text-sm text-slate-900">
                      <td colSpan={3} className="p-3">إجمالي ميزان المراجعة:</td>
                      <td className="p-3 text-emerald-700">{data.totalDebit?.toLocaleString()} {currencySymbol}</td>
                      <td className="p-3 text-rose-700">{data.totalCredit?.toLocaleString()} {currencySymbol}</td>
                      <td className="p-3">{data.balanced ? "متوازن ✓" : "—"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* 4. CASH FLOW */}
          {reportType === "cash_flow" && (
            <div className="max-w-xl mx-auto space-y-3 bg-slate-50 p-5 rounded-2xl border border-slate-200">
              <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2">التدفقات النقدية التشغيلية</h3>
              <div className="flex justify-between font-bold text-emerald-700">
                <span>المتحصلات النقدية من العملاء (+)</span>
                <span>{data.customerCollections?.toLocaleString()} {currencySymbol}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-700">
                <span>المدفوعات النقدية للموردين (-)</span>
                <span>-{data.supplierPayments?.toLocaleString()} {currencySymbol}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-700">
                <span>المصروفات النقدية المباشرة والعمومية (-)</span>
                <span>-{data.expensePayments?.toLocaleString()} {currencySymbol}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-700">
                <span>رواتب وأجور الموظفين المنصرفة (-)</span>
                <span>-{data.payrollPayments?.toLocaleString()} {currencySymbol}</span>
              </div>
              <div className="flex justify-between font-extrabold text-base pt-3 border-t text-slate-900">
                <span>صافي التغير النقدي التشغيلي:</span>
                <span className={data.netOperatingCashFlow >= 0 ? "text-emerald-700" : "text-rose-700"}>
                  {data.netOperatingCashFlow?.toLocaleString()} {currencySymbol}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Renders one chart-of-accounts group: header + accounts + subtotal
const GroupRows: React.FC<{ group: any; currencySymbol: string }> = ({ group, currencySymbol }) => {
  return (
    <>
      <tr className="bg-blue-50/70">
        <td colSpan={6} className="p-2.5">
          <span className="font-extrabold text-blue-900 text-[13px]">{group.name}</span>
        </td>
      </tr>
      {group.accounts?.map((a: any) => (
        <tr key={a.code} className="hover:bg-slate-50">
          <td className="p-3 font-mono font-bold text-slate-500">{a.code}</td>
          <td className="p-3 font-bold text-slate-900">{a.name}</td>
          <td className="p-3 text-[11px] text-slate-500">{a.source}</td>
          <td className="p-3 font-bold text-emerald-700">{a.debit > 0 ? fmt(a.debit) : "-"}</td>
          <td className="p-3 font-bold text-rose-700">{a.credit > 0 ? fmt(a.credit) : "-"}</td>
          <td className="p-3">
            <span className={`font-black ${a.balance >= 0 ? "text-slate-900" : "text-slate-900"}`}>
              {Math.abs(a.balance).toLocaleString()}{" "}
              <span className="text-[10px] text-slate-400">{a.balance >= 0 ? "مدين" : "دائن"}</span>
            </span>
          </td>
        </tr>
      ))}
      <tr className="bg-slate-50 font-bold text-slate-600">
        <td colSpan={3} className="p-2.5 text-[11px]">إجمالي {group.name}:</td>
        <td className="p-2.5 font-black text-emerald-700">{group.subtotalDebit > 0 ? fmt(group.subtotalDebit) : "-"}</td>
        <td className="p-2.5 font-black text-rose-700">{group.subtotalCredit > 0 ? fmt(group.subtotalCredit) : "-"}</td>
        <td className="p-2.5 text-[11px]">{currencySymbol}</td>
      </tr>
    </>
  );
};
