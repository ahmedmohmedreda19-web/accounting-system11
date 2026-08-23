"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { fmt } from "@/lib/format";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";

import React, { useState, useEffect } from "react";
import {
  Landmark,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  History,
  Building2,
  Wallet,
  CheckCircle2,
  X,
  Search,
  Trash2,
} from "lucide-react";

interface TreasuriesViewProps {
  treasuries: any[];
  currencySymbol?: string;
  onRefresh: () => void;
}

export const TreasuriesView: React.FC<TreasuriesViewProps> = ({
  treasuries,
  currencySymbol = "ج.م",
  onRefresh,
}) => {
  const [selectedTreasury, setSelectedTreasury] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Voucher Form State
  const [voucherType, setVoucherType] = useState<"deposit" | "withdrawal">("deposit");
  const [voucherTreasuryId, setVoucherTreasuryId] = useState("");
  const [voucherAmount, setVoucherAmount] = useState("");
  const [voucherDate, setVoucherDate] = useState(new Date().toISOString().split("T")[0]);
  const [voucherDescription, setVoucherDescription] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [voucherSuccess, setVoucherErrorSuccess] = useState("");

  // Transfer Form State
  const [fromTreasuryId, setFromTreasuryId] = useState("");
  const [toTreasuryId, setToTreasuryId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split("T")[0]);
  const [transferNotes, setTransferNotes] = useState("");
  const [transferError, setTransferError] = useState("");

  // Add Treasury Form
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"cash" | "bank">("cash");
  const [newBankName, setNewBankName] = useState("");
  const [newAccountNo, setNewAccountNo] = useState("");
  const [newInitialBalance, setNewInitialBalance] = useState("0");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    if (treasuries.length > 0 && !selectedTreasury) {
      setSelectedTreasury(treasuries[0]);
    }
  }, [treasuries]);

  useEffect(() => {
    if (selectedTreasury) {
      fetchTransactions(selectedTreasury.id);
    }
  }, [selectedTreasury]);

  const fetchTransactions = async (id: number) => {
    setLoadingTx(true);
    try {
      const res = await fetch(`/api/treasuries/${id}/transactions`);
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTx(false);
    }
  };

  const handleDeleteTreasury = async (treasury: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف «${treasury.name}»؟ سيتم حذف حركاتها ومصاريفها المرتبطة.`)) return;
    const res = await fetch("/api/treasuries", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: treasury.id }),
    });
    const data = await res.json();
    if (data.success) {
      setSelectedTreasury(null);
      onRefresh();
    } else {
      await showAlert(data.error || "تعذر حذف الخزينة");
    }
  };

  const handleAddTreasury = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/treasuries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode,
          name: newName,
          type: newType,
          bankName: newBankName,
          accountNumber: newAccountNo,
          initialBalance: newInitialBalance,
          notes: newNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setNewName("");
        setNewBankName("");
        setNewAccountNo("");
        setNewInitialBalance("0");
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherError("");
    try {
      const res = await fetch("/api/treasuries/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          treasuryId: voucherTreasuryId,
          type: voucherType,
          amount: voucherAmount,
          date: voucherDate,
          description: voucherDescription,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const trName = treasuries.find((t) => String(t.id) === String(voucherTreasuryId))?.name || "—";
        setShowVoucherModal(false);
        setVoucherAmount("");
        setVoucherDescription("");
        onRefresh();
        if (selectedTreasury) fetchTransactions(selectedTreasury.id);
        requestPreview({
          title: voucherType === "deposit" ? "سند قبض (إيداع نقدي)" : "سند صرف (سحب نقدي)",
          meta: [
            { label: "رقم الحركة", value: data.transaction?.txNumber || "—" },
            { label: "التاريخ", value: voucherDate },
            { label: "الخزينة / الحساب", value: trName },
            { label: "البيان", value: voucherDescription },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [
            { k: "قيمة السند", v: parseFloat(voucherAmount) || 0 },
            { k: "الرصيد بعد الحركة", v: parseFloat(data.newBalance) || 0 },
          ],
          summary: [
            {
              label: voucherType === "deposit" ? "قيمة الإيداع" : "قيمة الصرف",
              value: num(voucherAmount),
              tone: voucherType === "deposit" ? "credit" : "debit",
              highlight: true,
            },
          ],
        });
      } else {
        setVoucherError(data.error);
      }
    } catch (err: any) {
      setVoucherError("حدث خطأ أثناء الاتصال بالنظام");
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError("");
    try {
      const res = await fetch("/api/treasuries/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromTreasuryId,
          toTreasuryId,
          amount: transferAmount,
          date: transferDate,
          notes: transferNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const fromName = treasuries.find((t) => String(t.id) === String(fromTreasuryId))?.name || "—";
        const toName = treasuries.find((t) => String(t.id) === String(toTreasuryId))?.name || "—";
        setShowTransferModal(false);
        setTransferAmount("");
        setTransferNotes("");
        onRefresh();
        if (selectedTreasury) fetchTransactions(selectedTreasury.id);
        requestPreview({
          title: "سند تحويل بين الخزائن",
          meta: [
            { label: "التاريخ", value: transferDate },
            { label: "من", value: fromName },
            { label: "إلى", value: toName },
            { label: "ملاحظات", value: transferNotes || "—" },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: "قيمة التحويل", v: parseFloat(transferAmount) || 0 }],
          summary: [{ label: "قيمة التحويل", value: num(transferAmount), tone: "debit", highlight: true }],
        });
      } else {
        setTransferError(data.error);
      }
    } catch (err) {
      setTransferError("حدث خطأ أثناء إجراء التحويل");
    }
  };

  const totalBalanceAll = treasuries.reduce((acc, t) => acc + parseFloat(t.balance || "0"), 0);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-blue-600" />
            <span>إدارة الخزائن والحسابات البنكية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إجمالي السيولة الحالية بكافة الخزائن:{" "}
            <span className="font-bold text-slate-900 text-sm">
              {totalBalanceAll.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setVoucherType("deposit");
              setVoucherTreasuryId(treasuries[0]?.id?.toString() || "");
              setShowVoucherModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>سند قبض / إيداع</span>
          </button>

          <button
            onClick={() => {
              setVoucherType("withdrawal");
              setVoucherTreasuryId(treasuries[0]?.id?.toString() || "");
              setShowVoucherModal(true);
            }}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>سند صرف / سحب</span>
          </button>

          <button
            onClick={() => {
              if (treasuries.length >= 2) {
                setFromTreasuryId(treasuries[0]?.id?.toString());
                setToTreasuryId(treasuries[1]?.id?.toString());
                setShowTransferModal(true);
              }
            }}
            disabled={treasuries.length < 2}
            className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs transition disabled:opacity-50"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>تحويل بين الخزائن</span>
          </button>

          <PrintButton
            tone="dark"
            label="طباعة أرصدة الخزائن"
            options={{
              title: "كشف أرصدة الخزائن والحسابات البنكية",
              columns: [
                { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                { header: "الكود", render: (t) => t.code },
                { header: "اسم الخزينة / البنك", render: (t) => t.name },
                { header: "النوع", align: "center", render: (t) => (t.type === "bank" ? "حساب بنكي" : "خزينة نقدية") },
                { header: "البنك", render: (t) => t.bankName || "-" },
                { header: "رقم الحساب", render: (t) => t.accountNumber || "-" },
                { header: "الرصيد المتاح", align: "left", render: (t) => num(t.balance) },
              ],
              rows: treasuries,
              summary: [
                { label: "عدد الحسابات", value: String(treasuries.length), highlight: true },
                { label: "إجمالي السيولة", value: num(totalBalanceAll), tone: "credit" },
              ],
            }}
          />

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة خزينة/بنك</span>
          </button>
        </div>
      </div>

      {/* Treasuries Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {treasuries.map((t) => {
          const isBank = t.type === "bank";
          const isSelected = selectedTreasury?.id === t.id;
          const bal = parseFloat(t.balance || "0");

          return (
            <div
              key={t.id}
              onClick={() => setSelectedTreasury(t)}
              className={`cursor-pointer p-5 rounded-2xl border transition-all duration-150 ${
                isSelected
                  ? "bg-blue-50/50 border-blue-500 shadow-md ring-2 ring-blue-500/20"
                  : "bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-xs"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isBank ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {isBank ? <Building2 className="w-5 h-5" /> : <Wallet className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{t.name}</h3>
                    <p className="text-xs text-slate-500 font-mono">{t.code}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {t.isDefault && (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 font-bold text-[10px] rounded-full">
                      الرئيسية
                    </span>
                  )}
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDeleteTreasury(t);
                    }}
                    title="حذف الخزينة"
                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 block">الرصيد المتاح</span>
                  <span className="text-xl font-black text-slate-900">
                    {bal.toLocaleString("ar-EG", { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-slate-500 font-medium mr-1">{currencySymbol}</span>
                </div>

                <span className="text-xs font-bold text-blue-600 hover:underline">
                  كشف الحساب ←
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Treasury Transaction History */}
      {selectedTreasury && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <span>سجل حركة الخزينة: {selectedTreasury.name}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                تاريخ المقبوضات والمدفوعات برقم الحركة ورصيد ما بعد العملية
              </p>
            </div>

            <div className="flex items-center gap-3">
              <PrintButton
                tone="blue"
                label="طباعة كشف الحركة"
                options={{
                  title: "كشف حركة خزينة",
                  orientation: "landscape",
                  meta: [
                    { label: "اسم الخزينة", value: selectedTreasury.name },
                    { label: "الكود", value: selectedTreasury.code },
                    { label: "النوع", value: selectedTreasury.type === "bank" ? "حساب بنكي" : "خزينة نقدية" },
                    { label: "عدد الحركات", value: String(transactions.length) },
                  ],
                  columns: [
                    { header: "رقم الحركة", render: (t) => t.txNumber },
                    { header: "التاريخ", align: "center", render: (t) => t.date },
                    { header: "النوع", align: "center", render: (t) => (t.type === "deposit" || t.type === "transfer_in" ? "قبض / إيداع" : "صرف / سحب") },
                    { header: "البيان", render: (t) => t.description },
                    { header: "مقبوضات (+)", align: "left", render: (t) => (t.type === "deposit" || t.type === "transfer_in" ? num(t.amount) : "-") },
                    { header: "مدفوعات (-)", align: "left", render: (t) => (t.type === "deposit" || t.type === "transfer_in" ? "-" : num(t.amount)) },
                    { header: "الرصيد بعد الحركة", align: "left", render: (t) => num(t.balanceAfter) },
                  ],
                  rows: transactions,
                  summary: [
                    {
                      label: "إجمالي المقبوضات",
                      value: num(transactions.filter((t: any) => t.type === "deposit" || t.type === "transfer_in").reduce((a: number, t: any) => a + parseFloat(t.amount || "0"), 0)),
                      tone: "credit",
                    },
                    {
                      label: "إجمالي المدفوعات",
                      value: num(transactions.filter((t: any) => t.type !== "deposit" && t.type !== "transfer_in").reduce((a: number, t: any) => a + parseFloat(t.amount || "0"), 0)),
                      tone: "debit",
                    },
                    { label: "الرصيد الحالي", value: num(selectedTreasury.balance), highlight: true },
                  ],
                }}
              />
              <div className="text-left">
                <span className="text-xs text-slate-500">الرصيد المعتمد: </span>
                <span className="text-base font-black text-emerald-600">
                  {fmt(parseFloat(selectedTreasury.balance || "0"))} {currencySymbol}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3">رقم الحركة</th>
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">نوع الحركة</th>
                  <th className="p-3">البيان / الشرح</th>
                  <th className="p-3 text-emerald-700">مقبوضات (+)</th>
                  <th className="p-3 text-rose-700">مدفوعات (-)</th>
                  <th className="p-3">الرصيد بعدها</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {loadingTx ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">جاري تحميل كشف الحساب...</td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">لا توجد حركات سابقة لهذه الخزينة</td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const isIn = tx.type === "deposit" || tx.type === "transfer_in";
                    const amt = parseFloat(tx.amount || "0");
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono text-slate-500">{tx.txNumber}</td>
                        <td className="p-3">{tx.date}</td>
                        <td className="p-3 font-bold">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] ${
                              isIn ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {isIn ? "إيداع / قبض" : "صرف / سحب"}
                          </span>
                        </td>
                        <td className="p-3 max-w-xs font-semibold text-slate-900">{tx.description}</td>
                        <td className="p-3 text-emerald-700 font-bold">
                          {isIn ? `+${fmt(amt)}` : "-"}
                        </td>
                        <td className="p-3 text-rose-700 font-bold">
                          {!isIn ? `-${fmt(amt)}` : "-"}
                        </td>
                        <td className="p-3 font-black text-slate-900">
                          {fmt(parseFloat(tx.balanceAfter))} {currencySymbol}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Add Treasury */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة خزينة / حساب بنكي جديد</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTreasury} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">اسم الخزينة أو البنك *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="مثال: الخزينة الفرعية، البنك الأهلي المصري"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">نوع الحساب</label>
                <select
                  value={newType}
                  onChange={(e: any) => setNewType(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="cash">خزينة نقدية (Cash Safe)</option>
                  <option value="bank">حساب بنكي (Bank Account)</option>
                </select>
              </div>

              {newType === "bank" && (
                <>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">اسم البنك والفرع</label>
                    <input
                      type="text"
                      value={newBankName}
                      onChange={(e) => setNewBankName(e.target.value)}
                      placeholder="البنك التجاري الدولي - فرع المعادي"
                      className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">رقم الحساب / IBAN</label>
                    <input
                      type="text"
                      value={newAccountNo}
                      onChange={(e) => setNewAccountNo(e.target.value)}
                      placeholder="EG120000..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 outline-none font-mono"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">رصيد أول المدة ({currencySymbol})</label>
                <input
                  type="number"
                  step="0.01"
                  value={newInitialBalance}
                  onChange={(e) => setNewInitialBalance(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none font-mono"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  حفظ الحساب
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
      )}

      {/* Modal 2: Voucher Modal (سند قبض / صرف) */}
      {showVoucherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">
                {voucherType === "deposit" ? "سند قبض / إيداع نقدي" : "سند صرف / سحب نقدي"}
              </h3>
              <button onClick={() => setShowVoucherModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {voucherError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {voucherError}
              </div>
            )}

            <form onSubmit={handleCreateVoucher} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">الخزينة أو الحساب المستهدف *</label>
                <select
                  value={voucherTreasuryId}
                  onChange={(e) => setVoucherTreasuryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {treasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (المتاح: {fmt(parseFloat(t.balance))} {currencySymbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">المبلغ المطلوب ({currencySymbol}) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={voucherAmount}
                  onChange={(e) => setVoucherAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-base font-bold outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">التاريخ *</label>
                <input
                  type="date"
                  required
                  value={voucherDate}
                  onChange={(e) => setVoucherDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">بيان السند / الملاحظات *</label>
                <textarea
                  required
                  rows={2}
                  value={voucherDescription}
                  onChange={(e) => setVoucherDescription(e.target.value)}
                  placeholder="سداد نقدي من العميل / مصروفات نثرية / رأس مال جديد..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className={`flex-1 font-bold py-2.5 rounded-xl text-white transition ${
                    voucherType === "deposit" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  تأكيد وتغذية الخزينة
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoucherModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">تحويل نقدي بين الخزائن والبنوك</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {transferError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransfer} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">من خزينة (المحول منها) *</label>
                <select
                  value={fromTreasuryId}
                  onChange={(e) => setFromTreasuryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {treasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (المتاح: {fmt(parseFloat(t.balance))} {currencySymbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">إلى خزينة (المحول إليها) *</label>
                <select
                  value={toTreasuryId}
                  onChange={(e) => setToTreasuryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {treasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">مبلغ التحويل ({currencySymbol}) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-base font-bold outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">ملاحظات التحويل</label>
                <input
                  type="text"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="تحويل سيولة نقدية لإيداع بالبنك..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  تنفيذ التحويل المالي
                </button>
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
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
