"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";

import React, { useState } from "react";
import { Receipt, Plus, Search, Printer, CreditCard, Trash2, X, CheckCircle } from "lucide-react";
import { InvoicePrintModal } from "@/components/ui/InvoicePrintModal";
import { num } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";
import { fmt } from "@/lib/format";

interface InvoicesViewProps {
  invoices: any[];
  customers: any[];
  treasuries: any[];
  settings: any;
  currencySymbol?: string;
  onRefresh: () => void;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  invoices,
  customers,
  treasuries,
  settings,
  currencySymbol = "ج.م",
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Selected Invoice for Payment or Print
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentTreasuryId, setPaymentTreasuryId] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paymentError, setPaymentError] = useState("");

  // Create Invoice Form State
  const [customerId, setCustomerId] = useState("");
  const [treasuryId, setTreasuryId] = useState("");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState("");
  const [taxRate, setTaxRate] = useState(settings?.defaultVatRate || "14.00");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [paidAmount, setPaidAmount] = useState("0");
  const [notes, setNotes] = useState("");

  // Dynamic Line Items
  const [items, setItems] = useState<Array<{ itemDescription: string; quantity: string; unitPrice: string }>>([
    { itemDescription: "", quantity: "1", unitPrice: "0" },
  ]);

  const [createError, setCreateError] = useState("");

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(search.toLowerCase())
  );

  const addItemRow = () => {
    setItems([...items, { itemDescription: "", quantity: "1", unitPrice: "0" }]);
  };

  const removeItemRow = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (index: number, field: string, value: string) => {
    const updated = [...items];
    (updated[index] as any)[field] = value;
    setItems(updated);
  };

  // Subtotal calculation
  const subtotal = items.reduce((acc, it) => {
    const q = parseFloat(it.quantity) || 0;
    const p = parseFloat(it.unitPrice) || 0;
    return acc + q * p;
  }, 0);

  const disc = parseFloat(discountAmount) || 0;
  const vat = parseFloat(taxRate) || 0;
  const taxAmount = ((subtotal - disc) * vat) / 100;
  const totalAmount = subtotal - disc + taxAmount;

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");

    if (!customerId) {
      setCreateError("يرجى اختيار العميل");
      return;
    }

    if (items.some((it) => !it.itemDescription.trim())) {
      setCreateError("يرجى كتابة وصف لجميع بنود الفاتورة");
      return;
    }

    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          treasuryId: treasuryId || null,
          issueDate,
          dueDate: dueDate || null,
          items,
          taxRate,
          discountAmount,
          paidAmount,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const snapshot = items.map((it) => ({ ...it }));
        const cust = customers.find((c) => String(c.id) === String(customerId));
        const tr = treasuries.find((t) => String(t.id) === String(treasuryId));
        requestPreview({
          title: "فاتورة مبيعات ضريبية",
          subtitle: `رقم الفاتورة: ${data.invoice?.invoiceNumber || "—"}`,
          orientation: "landscape",
          meta: [
            { label: "العميل", value: cust?.name || "—" },
            { label: "تاريخ الفاتورة", value: issueDate },
            { label: "تاريخ الاستحقاق", value: dueDate || "—" },
            { label: "خزينة التحصيل", value: tr?.name || "آجل" },
          ],
          columns: [
            { header: "#", align: "center", render: (_r, i) => String(i + 1) },
            { header: "الوصف", render: (r) => r.itemDescription },
            { header: "الكمية", align: "center", render: (r) => num(r.quantity) },
            { header: "سعر الوحدة", align: "center", render: (r) => num(r.unitPrice) },
            { header: "الإجمالي", align: "left", render: (r) => num((parseFloat(r.quantity) || 0) * (parseFloat(r.unitPrice) || 0)) },
          ],
          rows: snapshot,
          summary: [
            { label: "المجموع الفرعي", value: num(subtotal) },
            { label: "الخصم الممنوح", value: num(disc), tone: "debit" },
            { label: `ضريبة القيمة المضافة (${taxRate}%)`, value: num(taxAmount) },
            { label: "الإجمالي النهائي", value: num(totalAmount), highlight: true },
            { label: "المبلغ المدفوع", value: num(parseFloat(paidAmount) || 0), tone: "credit" },
            { label: "المتبقي", value: num(totalAmount - (parseFloat(paidAmount) || 0)), tone: "debit" },
          ],
          footerNote: notes || undefined,
        });
        setShowCreateModal(false);
        setItems([{ itemDescription: "", quantity: "1", unitPrice: "0" }]);
        setCustomerId("");
        setPaidAmount("0");
        setDiscountAmount("0");
        onRefresh();
      } else {
        setCreateError(data.error);
      }
    } catch (err: any) {
      setCreateError("حدث خطأ أثناء حفظ الفاتورة");
    }
  };

  const handleDeleteInvoice = async (inv: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف الفاتورة ${inv.invoiceNumber}؟`)) return;
    const res = await fetch(`/api/invoices/${inv.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف الفاتورة");
  };

  const handleOpenPrint = async (inv: any) => {
    setSelectedInvoice(inv);
    try {
      const res = await fetch(`/api/invoices/${inv.id}`);
      const data = await res.json();
      if (data.success) {
        setInvoiceItems(data.items);
        setShowPrintModal(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenPayment = (inv: any) => {
    setSelectedInvoice(inv);
    const rem = parseFloat(inv.totalAmount) - parseFloat(inv.paidAmount);
    setPaymentAmount(rem.toString());
    setPaymentTreasuryId(treasuries[0]?.id?.toString() || "");
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError("");
    try {
      const res = await fetch(`/api/invoices/${selectedInvoice.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: paymentAmount,
          treasuryId: paymentTreasuryId,
          notes: paymentNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const tr = treasuries.find((t) => String(t.id) === String(paymentTreasuryId));
        requestPreview({
          title: "سند قبض - تحصيل دفعة",
          meta: [
            { label: "رقم الفاتورة", value: selectedInvoice?.invoiceNumber || "—" },
            { label: "العميل", value: selectedInvoice?.customerName || "—" },
            { label: "الخزينة", value: tr?.name || "—" },
            { label: "التاريخ", value: new Date().toISOString().split("T")[0] },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: "قيمة الدفعة المحصلة", v: parseFloat(paymentAmount) || 0 }],
          summary: [{ label: "قيمة الدفعة", value: num(paymentAmount), tone: "credit", highlight: true }],
          footerNote: paymentNotes || undefined,
        });
        setShowPaymentModal(false);
        setPaymentAmount("");
        onRefresh();
      } else {
        setPaymentError(data.error);
      }
    } catch (err) {
      setPaymentError("حدث خطأ أثناء تسجيل الدفعة");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-emerald-600" />
            <span>فواتير المبيعات والخدمات</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إصدار فواتير ضريبية وحساب المستحقات وتسجيل تحصيلات الخزينة
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="البحث برقم الفاتورة أو اسم العميل..."
              className="pr-9 pl-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            onClick={() => {
              if (customers.length > 0) setCustomerId(customers[0].id.toString());
              if (treasuries.length > 0) setTreasuryId(treasuries[0].id.toString());
              setShowCreateModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء فاتورة مبيعات</span>
          </button>
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3.5">رقم الفاتورة</th>
                <th className="p-3.5">اسم العميل</th>
                <th className="p-3.5">التاريخ</th>
                <th className="p-3.5">الإجمالي</th>
                <th className="p-3.5">المسدد</th>
                <th className="p-3.5">المتبقي</th>
                <th className="p-3.5">الحالة</th>
                <th className="p-3.5 text-center">العمليات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">لا توجد فواتير مبيعات مسجلة</td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const total = parseFloat(inv.totalAmount || "0");
                  const paid = parseFloat(inv.paidAmount || "0");
                  const rem = total - paid;

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 font-mono font-extrabold text-blue-600">{inv.invoiceNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900 text-sm">{inv.customerName}</td>
                      <td className="p-3.5 font-mono">{inv.issueDate}</td>
                      <td className="p-3.5 font-black text-slate-900">
                        {total.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                      </td>
                      <td className="p-3.5 font-bold text-emerald-600">
                        {paid.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                      </td>
                      <td className="p-3.5 font-bold text-rose-600">
                        {rem.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            inv.status === "paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : inv.status === "partial"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {inv.status === "paid"
                            ? "مسددة بالكامل"
                            : inv.status === "partial"
                            ? "مسددة جزئياً"
                            : "غير مسددة"}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {rem > 0 && (
                            <button
                              onClick={() => handleOpenPayment(inv)}
                              className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1 rounded-lg transition"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>تحصيل</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenPrint(inv)}
                            className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-lg transition"
                          >
                            <Printer className="w-3.5 h-3.5 text-blue-600" />
                            <span>طباعة</span>
                          </button>
                          <button
                            onClick={() => handleDeleteInvoice(inv)}
                            title="حذف الفاتورة"
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Create Invoice */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إنشاء فاتورة مبيعات جديدة</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">العميل *</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                  >
                    <option value="">-- اختر العميل --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الفاتورة *</label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الاستحقاق</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-slate-800">بنود الاصناف والخدمات</span>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="flex items-center gap-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold px-2.5 py-1 rounded-lg text-[11px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة بند</span>
                  </button>
                </div>

                {items.map((it, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="وصف السلعة أو الخدمة..."
                      value={it.itemDescription}
                      onChange={(e) => handleItemChange(idx, "itemDescription", e.target.value)}
                      className="flex-2 p-2 bg-white rounded-lg border border-slate-300 outline-none"
                    />
                    <input
                      type="number"
                      placeholder="الكمية"
                      value={it.quantity}
                      onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                      className="w-20 p-2 bg-white rounded-lg border border-slate-300 text-center font-mono outline-none"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="السعر"
                      value={it.unitPrice}
                      onChange={(e) => handleItemChange(idx, "unitPrice", e.target.value)}
                      className="w-28 p-2 bg-white rounded-lg border border-slate-300 text-center font-mono outline-none"
                    />
                    <div className="w-28 text-left font-bold text-slate-900 p-2 font-mono">
                      {((parseFloat(it.quantity) || 0) * (parseFloat(it.unitPrice) || 0)).toLocaleString()} {currencySymbol}
                    </div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Financial Calculation Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-100 p-3 rounded-xl">
                <div>
                  <label className="font-bold text-slate-700 block mb-0.5">نسبة الضريبة %</label>
                  <input
                    type="number"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-0.5">الخصم الممنوح ({currencySymbol})</label>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-0.5">التحصيل الفوري ({currencySymbol})</label>
                  <input
                    type="number"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold text-emerald-700 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-0.5">خزينة التحصيل</label>
                  <select
                    value={treasuryId}
                    onChange={(e) => setTreasuryId(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold outline-none"
                  >
                    <option value="">بدون سداد فوري (آجل)</option>
                    {treasuries.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Summary Totals Footer */}
              <div className="bg-slate-900 text-white p-4 rounded-xl flex justify-between items-center text-xs">
                <div>
                  <span>المجموع الفرعي: </span>
                  <span className="font-bold font-mono">{fmt(subtotal)} {currencySymbol}</span>
                  <span className="mx-2">•</span>
                  <span>الضريبة: </span>
                  <span className="font-bold font-mono">{fmt(taxAmount)} {currencySymbol}</span>
                </div>
                <div>
                  <span className="font-bold text-sm text-emerald-400">
                    الإجمالي النهائي: {fmt(totalAmount)} {currencySymbol}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  إصدار وحفظ الفاتورة
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Payment Modal */}
      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">
                تحصيل دفعة - فاتورة رقم {selectedInvoice.invoiceNumber}
              </h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {paymentError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {paymentError}
              </div>
            )}

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">المبلغ المحصل ({currencySymbol}) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-base font-bold outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الإيداع في خزينة *</label>
                <select
                  value={paymentTreasuryId}
                  onChange={(e) => setPaymentTreasuryId(e.target.value)}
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
                <label className="font-bold text-slate-700 block mb-1">ملاحظات التحصيل</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="سداد نقدي / شيك / تحويل بنكي..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  تأكيد التحصيل والتغذية
                </button>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Printable Tax Invoice */}
      <InvoicePrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        invoice={selectedInvoice}
        items={invoiceItems}
        settings={settings}
        type="sale"
      />
    </div>
  );
};
