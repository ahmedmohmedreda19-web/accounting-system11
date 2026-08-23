"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";

import { fmt } from "@/lib/format";
import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  ListTree,
  Search,
  Pencil,
} from "lucide-react";
import { buildJournalParties, PARTY_GROUPS, type JournalParty } from "@/lib/journalParties";

interface JournalViewProps {
  journalEntries: any[];
  accounts?: any[];
  customers?: any[];
  suppliers?: any[];
  treasuries?: any[];
  categories?: any[];
  employees?: any[];
  currencySymbol?: string;
  onRefresh: () => void;
}

const ACCOUNT_TYPES: Record<string, string> = {
  asset: "أصول",
  liability: "خصوم",
  equity: "حقوق ملكية",
  revenue: "إيرادات",
  expense: "مصروفات",
};

export const JournalView: React.FC<JournalViewProps> = ({
  journalEntries,
  accounts = [],
  customers = [],
  suppliers = [],
  treasuries = [],
  categories = [],
  employees = [],
  currencySymbol = "ج.م",
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<"entries" | "accounts">("entries");
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // Journal form
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState([
    { partyKey: "", accountCode: "", accountName: "", debit: "0", credit: "0", notes: "" },
    { partyKey: "", accountCode: "", accountName: "", debit: "0", credit: "0", notes: "" },
  ]);
  const [error, setError] = useState("");

  // Accounts form
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);
  const [accCode, setAccCode] = useState("");
  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState("asset");
  const [accNotes, setAccNotes] = useState("");
  const [accError, setAccError] = useState("");
  const [accountSearch, setAccountSearch] = useState("");

  const parties = useMemo(
    () =>
      buildJournalParties({
        accounts,
        customers,
        suppliers,
        treasuries,
        categories,
        employees,
      }),
    [accounts, customers, suppliers, treasuries, categories, employees]
  );

  const partiesByGroup = useMemo(() => {
    return PARTY_GROUPS.map((group) => ({
      ...group,
      items: parties.filter((p) => p.source === group.key),
    })).filter((g) => g.items.length > 0);
  }, [parties]);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.isActive !== false),
    [accounts]
  );

  useEffect(() => {
    if (parties.length >= 2) {
      setLines((prev) => {
        if (prev[0]?.partyKey || prev[0]?.accountCode) return prev;
        return [
          {
            partyKey: parties[0].key,
            accountCode: parties[0].code,
            accountName: parties[0].name,
            debit: "0",
            credit: "0",
            notes: "",
          },
          {
            partyKey: parties[1].key,
            accountCode: parties[1].code,
            accountName: parties[1].name,
            debit: "0",
            credit: "0",
            notes: "",
          },
        ];
      });
    }
  }, [parties]);

  const filteredEntries = journalEntries.filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.entryNumber?.toLowerCase().includes(q) ||
      e.description?.toLowerCase().includes(q) ||
      (e.lines || []).some(
        (l: any) =>
          l.accountCode?.toLowerCase().includes(q) ||
          l.accountName?.toLowerCase().includes(q)
      )
    );
  });

  const filteredAccounts = accounts.filter((a) => {
    if (!accountSearch.trim()) return true;
    const q = accountSearch.toLowerCase();
    return a.code?.toLowerCase().includes(q) || a.name?.toLowerCase().includes(q) || a.type?.toLowerCase().includes(q);
  });

  const addLine = () => {
    const fallback = parties[0];
    setLines([
      ...lines,
      {
        partyKey: fallback?.key || "",
        accountCode: fallback?.code || "",
        accountName: fallback?.name || "",
        debit: "0",
        credit: "0",
        notes: "",
      },
    ]);
  };

  const removeLine = (idx: number) => {
    if (lines.length > 2) setLines(lines.filter((_, i) => i !== idx));
  };

  const handleLineChange = (idx: number, field: string, val: string) => {
    const updated = [...lines];
    (updated[idx] as any)[field] = val;
    setLines(updated);
  };

  const handlePartySelect = (idx: number, partyKey: string) => {
    const party = parties.find((p) => p.key === partyKey);
    const updated = [...lines];
    updated[idx] = {
      ...updated[idx],
      partyKey,
      accountCode: party?.code || "",
      accountName: party?.name || "",
    };
    setLines(updated);
  };

  const totalDebit = lines.reduce((acc, l) => acc + (parseFloat(l.debit) || 0), 0);
  const totalCredit = lines.reduce((acc, l) => acc + (parseFloat(l.credit) || 0), 0);
  const diff = Math.abs(totalDebit - totalCredit);
  const isBalanced = diff < 0.01 && totalDebit > 0;

  const handleDeleteEntry = async (entry: any) => {
    if (!(await confirmDialog(`هل أنت متأكد من حذف القيد ${entry.entryNumber}؟`))) return;
    const res = await fetch("/api/journal-entries", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: entry.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف القيد");
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (parties.length === 0) {
      setError("لا توجد أطراف متاحة. أضف عملاء/موردين/خزائن/حسابات أولاً");
      return;
    }

    if (lines.some((l) => !l.accountCode || !l.accountName || !l.partyKey)) {
      setError("اختر طرفاً لكل سطر من العملاء أو الموردين أو الخزائن أو الحسابات");
      return;
    }

    if (!isBalanced) {
      setError("القيد المحاسبي غير متوازن! يجب أن يتساوى المجموع المدين مع الدائن");
      return;
    }

    try {
      const res = await fetch("/api/journal-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, description, lines }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setDescription("");
        onRefresh();
        requestPreview({
          title: "قيد يومية محاسبي",
          meta: [
            { label: "رقم القيد", value: data.journalEntry?.entryNumber || "—" },
            { label: "التاريخ", value: date },
            { label: "عدد الأطراف", value: String(lines.length) },
          ],
          columns: [
            { header: "رقم الحساب", align: "center", render: (l) => l.accountCode },
            { header: "اسم الحساب", render: (l) => l.accountName },
            { header: "مدين", align: "left", render: (l) => (parseFloat(l.debit) > 0 ? num(parseFloat(l.debit)) : "-") },
            { header: "دائن", align: "left", render: (l) => (parseFloat(l.credit) > 0 ? num(parseFloat(l.credit)) : "-") },
            { header: "ملاحظات", render: (l) => l.notes || "-" },
          ],
          rows: lines,
          summary: [
            { label: "إجمالي المدين", value: num(totalDebit), tone: "credit" },
            { label: "إجمالي الدائن", value: num(totalCredit), tone: "debit" },
          ],
          footerNote: `البيان العام للقيد: ${description}`,
        });
      } else {
        setError(data.error);
      }
    } catch {
      setError("حدث خطأ أثناء حفظ قيد اليومية");
    }
  };

  const openAddAccount = () => {
    setEditingAccount(null);
    setAccCode("");
    setAccName("");
    setAccType("asset");
    setAccNotes("");
    setAccError("");
    setShowAccountModal(true);
  };

  const openEditAccount = (acc: any) => {
    setEditingAccount(acc);
    setAccCode(acc.code);
    setAccName(acc.name);
    setAccType(acc.type || "asset");
    setAccNotes(acc.notes || "");
    setAccError("");
    setShowAccountModal(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccError("");
    try {
      const res = await fetch("/api/accounts", {
        method: editingAccount ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingAccount?.id,
          code: accCode,
          name: accName,
          type: accType,
          notes: accNotes,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAccountModal(false);
        onRefresh();
      } else {
        setAccError(data.error || "تعذر حفظ الحساب");
      }
    } catch {
      setAccError("حدث خطأ أثناء حفظ الحساب");
    }
  };

  const handleDeleteAccount = async (acc: any) => {
    if (!(await confirmDialog(`هل أنت متأكد من حذف الحساب ${acc.code} — ${acc.name}؟`))) return;
    const res = await fetch("/api/accounts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: acc.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف الحساب");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-blue-600" />
            <span>قيود اليومية ودليل الحسابات</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            أطراف القيد تُجلب من العملاء والموردين والخزائن والتكاليف والموظفين ودليل الحسابات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              onClick={() => setSubTab("entries")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                subTab === "entries" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              قيود اليومية
            </button>
            <button
              onClick={() => setSubTab("accounts")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                subTab === "accounts" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
              }`}
            >
              دليل الحسابات ({accounts.length})
            </button>
          </div>

          {subTab === "entries" ? (
            <>
              <PrintButton
                tone="dark"
                label="طباعة دفتر اليومية"
                options={{
                  title: "دفتر قيود اليومية العامة",
                  subtitle: "جميع القيود المحاسبية المزدوجة المرحّلة",
                  orientation: "landscape",
                  columns: [
                    { header: "رقم القيد", render: (e) => e.entryNumber },
                    { header: "التاريخ", align: "center", render: (e) => e.date },
                    { header: "البيان", render: (e) => e.description },
                    { header: "عدد الأطراف", align: "center", render: (e) => String((e.lines || []).length) },
                    { header: "إجمالي المدين", align: "left", render: (e) => num(e.totalDebit) },
                    { header: "إجمالي الدائن", align: "left", render: (e) => num(e.totalCredit) },
                  ],
                  rows: journalEntries,
                  summary: [
                    { label: "عدد القيود", value: String(journalEntries.length), highlight: true },
                    {
                      label: "إجمالي المدين",
                      value: num(journalEntries.reduce((a: number, e: any) => a + parseFloat(e.totalDebit || "0"), 0)),
                      tone: "credit",
                    },
                    {
                      label: "إجمالي الدائن",
                      value: num(journalEntries.reduce((a: number, e: any) => a + parseFloat(e.totalCredit || "0"), 0)),
                      tone: "debit",
                    },
                  ],
                }}
              />
              <button
                onClick={() => {
                  if (parties.length === 0) {
                    setSubTab("accounts");
                    return;
                  }
                  setShowAddModal(true);
                }}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>قيد يومية جديد</span>
              </button>
            </>
          ) : (
            <>
              <PrintButton
                tone="dark"
                label="طباعة دليل الحسابات"
                options={{
                  title: "دليل الحسابات (أطراف القيود)",
                  columns: [
                    { header: "الكود", render: (a) => a.code },
                    { header: "اسم الحساب", render: (a) => a.name },
                    { header: "النوع", render: (a) => ACCOUNT_TYPES[a.type] || a.type },
                    { header: "الحالة", align: "center", render: (a) => (a.isActive === false ? "معطل" : "نشط") },
                    { header: "ملاحظات", render: (a) => a.notes || "-" },
                  ],
                  rows: accounts,
                  summary: [{ label: "عدد الحسابات", value: String(accounts.length), highlight: true }],
                }}
              />
              <button
                onClick={openAddAccount}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة طرف / حساب</span>
              </button>
            </>
          )}
        </div>
      </div>

      {subTab === "entries" ? (
        <>
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في القيود برقم القيد أو البيان أو الحساب..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {parties.length === 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 text-xs font-bold">
              لا توجد أطراف متاحة بعد. أضف عملاء أو موردين أو خزائن أو حسابات من أقسام البرنامج.
            </div>
          )}

          <div className="space-y-4">
            {filteredEntries.map((je) => (
              <div key={je.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-extrabold text-blue-600 text-sm">{je.entryNumber}</span>
                    <span className="font-semibold text-slate-700">{je.description}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-mono">{je.date}</span>
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">مرحّل</span>
                    <PrintButton
                      size="icon"
                      tone="indigo"
                      title={`طباعة القيد ${je.entryNumber}`}
                      options={{
                        title: "قيد يومية محاسبي",
                        meta: [
                          { label: "رقم القيد", value: je.entryNumber },
                          { label: "التاريخ", value: je.date },
                          { label: "عدد الأطراف", value: String((je.lines || []).length) },
                        ],
                        columns: [
                          { header: "رقم الحساب", align: "center", render: (l) => l.accountCode },
                          { header: "اسم الحساب", render: (l) => l.accountName },
                          { header: "مدين", align: "left", render: (l) => (parseFloat(l.debit) > 0 ? num(l.debit) : "-") },
                          { header: "دائن", align: "left", render: (l) => (parseFloat(l.credit) > 0 ? num(l.credit) : "-") },
                          { header: "ملاحظات", render: (l) => l.notes || "-" },
                        ],
                        rows: je.lines || [],
                        summary: [
                          { label: "إجمالي المدين", value: num(je.totalDebit), tone: "credit" },
                          { label: "إجمالي الدائن", value: num(je.totalCredit), tone: "debit" },
                        ],
                        footerNote: `البيان العام للقيد: ${je.description}`,
                      }}
                    />
                    <button
                      onClick={() => handleDeleteEntry(je)}
                      title="حذف القيد"
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="text-slate-500 font-bold border-b border-slate-100">
                        <th className="p-2.5">رقم الحساب</th>
                        <th className="p-2.5">اسم الطرف / الحساب</th>
                        <th className="p-2.5">النوع</th>
                        <th className="p-2.5">مدين (+)</th>
                        <th className="p-2.5">دائن (-)</th>
                        <th className="p-2.5">ملاحظات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {je.lines?.map((line: any) => (
                        <tr key={line.id} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-mono text-slate-500">{line.accountCode}</td>
                          <td className="p-2.5 font-bold text-slate-900">{line.accountName}</td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                              {line.partySource === "customer"
                                ? "عميل"
                                : line.partySource === "supplier"
                                ? "مورد"
                                : line.partySource === "treasury"
                                ? "خزينة/بنك"
                                : line.partySource === "expense_category"
                                ? "تكلفة"
                                : line.partySource === "employee"
                                ? "موظف"
                                : "حساب"}
                            </span>
                          </td>
                          <td className="p-2.5 font-bold text-emerald-700">
                            {parseFloat(line.debit) > 0 ? fmt(parseFloat(line.debit)) : "-"}
                          </td>
                          <td className="p-2.5 font-bold text-rose-700">
                            {parseFloat(line.credit) > 0 ? fmt(parseFloat(line.credit)) : "-"}
                          </td>
                          <td className="p-2.5 text-slate-500">{line.notes || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {filteredEntries.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-sm">
                لا توجد قيود يومية بعد
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListTree className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">دليل الحسابات</h3>
                <p className="text-[11px] text-slate-500">
                  الحسابات العامة + باقي الأطراف تُجلب تلقائياً من العملاء والموردين والخزائن والتكاليف والموظفين
                </p>
              </div>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="بحث بالكود أو الاسم..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3.5">الكود</th>
                  <th className="p-3.5">اسم الحساب</th>
                  <th className="p-3.5">النوع</th>
                  <th className="p-3.5">الحالة</th>
                  <th className="p-3.5">ملاحظات</th>
                  <th className="p-3.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      لا توجد حسابات. اضغط «إضافة طرف / حساب» للبدء.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-extrabold text-blue-700">{acc.code}</td>
                      <td className="p-3.5 font-bold text-slate-900">{acc.name}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                          {ACCOUNT_TYPES[acc.type] || acc.type}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-1 rounded-full font-bold ${acc.isActive === false ? "bg-slate-100 text-slate-500" : "bg-emerald-50 text-emerald-700"}`}>
                          {acc.isActive === false ? "معطل" : "نشط"}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500">{acc.notes || "—"}</td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openEditAccount(acc)} className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDeleteAccount(acc)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Journal Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full my-auto flex flex-col max-h-[92vh] min-h-0">
            <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة قيد يومية محاسبي مزدوج</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-6 py-4 min-h-0">
              {error && (
                <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleCreateEntry} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">البيان العام للقيد *</label>
                    <input
                      type="text"
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="قيد إثبات مبيعات / مصروفات..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">تاريخ القيد *</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                    />
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-extrabold text-slate-800">أطراف القيد</span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        اختر من العملاء / الموردين / الخزائن والبنوك / التكاليف / الموظفين / دليل الحسابات
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addLine}
                      className="flex items-center gap-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold px-2.5 py-1 rounded-lg text-[11px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة طرف</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-1">
                    {partiesByGroup.map((g) => (
                      <span key={g.key} className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                        {g.label}: {g.items.length}
                      </span>
                    ))}
                  </div>

                  {lines.map((l, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-slate-200">
                      <div className="col-span-12 sm:col-span-5">
                        <select
                          required
                          value={l.partyKey}
                          onChange={(e) => handlePartySelect(idx, e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-bold outline-none"
                        >
                          <option value="">— اختر طرفاً —</option>
                          {partiesByGroup.map((group) => (
                            <optgroup key={group.key} label={group.label}>
                              {group.items.map((party: JournalParty) => (
                                <option key={party.key} value={party.key}>
                                  {party.label}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="مدين"
                          value={l.debit}
                          onChange={(e) => handleLineChange(idx, "debit", e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-center font-mono text-emerald-700 font-bold outline-none"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="دائن"
                          value={l.credit}
                          onChange={(e) => handleLineChange(idx, "credit", e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-center font-mono text-rose-700 font-bold outline-none"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="text"
                          placeholder="ملاحظات"
                          value={l.notes}
                          onChange={(e) => handleLineChange(idx, "notes", e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 outline-none"
                        />
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {lines.length > 2 && (
                          <button type="button" onClick={() => removeLine(idx)} className="p-1 text-rose-500 hover:bg-rose-50 rounded">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className={`p-3.5 rounded-xl flex items-center justify-between text-xs font-bold ${
                    isBalanced
                      ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                      : "bg-rose-50 text-rose-900 border border-rose-200"
                  }`}
                >
                  <div>
                    <span>إجمالي المدين: {fmt(totalDebit)} {currencySymbol}</span>
                    <span className="mx-2">•</span>
                    <span>إجمالي الدائن: {fmt(totalCredit)} {currencySymbol}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isBalanced ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>القيد متوازن وجاهز للترحيل</span>
                      </>
                    ) : (
                      <span>الفرق: {fmt(diff)} {currencySymbol}</span>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={!isBalanced}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition"
                  >
                    حفظ وترحيل القيد
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Account Modal */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">
                {editingAccount ? "تعديل حساب" : "إضافة طرف / حساب جديد"}
              </h3>
              <button onClick={() => setShowAccountModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {accError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {accError}
              </div>
            )}

            <form onSubmit={handleSaveAccount} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">كود الحساب *</label>
                  <input
                    required
                    value={accCode}
                    onChange={(e) => setAccCode(e.target.value)}
                    placeholder="1101"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">نوع الحساب *</label>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                  >
                    {Object.entries(ACCOUNT_TYPES).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">اسم الحساب *</label>
                <input
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="النقدية بالخزينة"
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">ملاحظات</label>
                <input
                  value={accNotes}
                  onChange={(e) => setAccNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <div className="pt-2 flex gap-2">
                <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl">
                  حفظ الحساب
                </button>
                <button type="button" onClick={() => setShowAccountModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
