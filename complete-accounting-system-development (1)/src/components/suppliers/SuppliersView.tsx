"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";

import React, { useState } from "react";
import { Truck, Plus, Search, FileText, Phone, ShoppingCart, X, Trash2 } from "lucide-react";
import { fmt } from "@/lib/format";

interface SuppliersViewProps {
  suppliers: any[];
  currencySymbol?: string;
  onRefresh: () => void;
  setActiveTab: (tab: string) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  currencySymbol = "ج.م",
  onRefresh,
  setActiveTab,
}) => {
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [statementSupplier, setStatementSupplier] = useState<any>(null);
  const [statementLedger, setStatementLedger] = useState<any[]>([]);
  const [loadingStatement, setLoadingStatement] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [initialBalance, setInitialBalance] = useState("0");
  const [notes, setNotes] = useState("");

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      (s.phone && s.phone.includes(search))
  );

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          taxNumber,
          initialBalance,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setName("");
        setPhone("");
        setEmail("");
        setAddress("");
        setTaxNumber("");
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSupplier = async (sup: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف المورد «${sup.name}»؟ سيتم حذف فواتير المشتريات التابعة أيضاً.`)) return;
    const res = await fetch("/api/suppliers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sup.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف المورد");
  };

  const openStatement = async (sup: any) => {
    setStatementSupplier(sup);
    setLoadingStatement(true);
    try {
      const res = await fetch(`/api/suppliers/${sup.id}/statement`);
      const data = await res.json();
      if (data.success) {
        setStatementLedger(data.ledger);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStatement(false);
    }
  };

  const totalPayables = suppliers.reduce((acc, s) => acc + parseFloat(s.balance || "0"), 0);

  return (
    <div className="space-y-6">
      {/* Header & Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Truck className="w-6 h-6 text-rose-600" />
            <span>إدارة حسابات الموردين والشركات</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إجمالي الديون القائمة للموردين:{" "}
            <span className="font-bold text-rose-600 text-sm">
              {totalPayables.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="البحث باسم المورد، الكود، الهاتف..."
              className="pr-9 pl-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <PrintButton
              tone="dark"
              label="طباعة كشف الموردين"
              options={{
                title: "كشف حساب الموردين والالتزامات",
                subtitle: "جميع الموردين مع أرصدة الديون المستحقة",
                orientation: "landscape",
                columns: [
                  { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                  { header: "الكود", render: (s) => s.code },
                  { header: "اسم المورد", render: (s) => s.name },
                  { header: "الهاتف", render: (s) => s.phone || "-" },
                  { header: "العنوان", render: (s) => s.address || "-" },
                  { header: "الرقم الضريبي", render: (s) => s.taxNumber || "-" },
                  { header: "الرصيد المستحق", align: "left", render: (s) => num(s.balance) },
                ],
                rows: filteredSuppliers,
                summary: [
                  { label: "عدد الموردين", value: String(filteredSuppliers.length), highlight: true },
                  { label: "إجمالي الالتزامات", value: num(totalPayables), tone: "debit" },
                ],
              }}
            />
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>مورد جديد</span>
            </button>
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3.5">الكود</th>
                <th className="p-3.5">اسم المورد / الشركة</th>
                <th className="p-3.5">بيانات الاتصال</th>
                <th className="p-3.5">الرقم الضريبي</th>
                <th className="p-3.5">الرصيد المستحق للمورد</th>
                <th className="p-3.5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">لا يوجد موردين مطابقين للبحث</td>
                </tr>
              ) : (
                filteredSuppliers.map((sup) => {
                  const bal = parseFloat(sup.balance || "0");
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 font-mono text-slate-500 font-bold">{sup.code}</td>
                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900 text-sm">{sup.name}</div>
                        {sup.address && <div className="text-[11px] text-slate-400">{sup.address}</div>}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1 text-slate-800 dir-ltr text-right">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{sup.phone || "-"}</span>
                        </div>
                        {sup.email && <div className="text-[11px] text-slate-400">{sup.email}</div>}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{sup.taxNumber || "-"}</td>
                      <td className="p-3.5">
                        <span
                          className={`font-black text-sm ${
                            bal > 0 ? "text-rose-600" : "text-slate-500"
                          }`}
                        >
                          {bal.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openStatement(sup)}
                            className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-1.5 rounded-lg transition"
                          >
                            <FileText className="w-3.5 h-3.5 text-rose-600" />
                            <span>كشف الحساب</span>
                          </button>
                          <button
                            onClick={() => setActiveTab("suppliers")}
                            className="flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-1.5 rounded-lg transition"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>فاتورة توريد</span>
                          </button>
                          <button
                            onClick={() => handleDeleteSupplier(sup)}
                            title="حذف المورد"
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

      {/* Modal 1: Add Supplier */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة مورد جديد</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSupplier} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">اسم المورد / الشركة المصنعة *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: شركة الحديد والصلب"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-500 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">رقم الهاتف</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01000000000"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none dir-ltr text-right"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sales@supplier.com"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none dir-ltr text-right"
                  />
                </div>

                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">العنوان والمقر</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="المنطقة الصناعية - 6 أكتوبر"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">الرقم الضريبي للمورد</label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="998-112-004"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">الرصيد الافتتاحي السابق ({currencySymbol})</label>
                  <input
                    type="number"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    placeholder="موجب إذا كنا ندين للمورد"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  حفظ المورد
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

      {/* Modal 2: Supplier Statement */}
      {statementSupplier && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-6 relative max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 mb-4 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  كشف حساب تفصيلي: {statementSupplier.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">كود المورد: {statementSupplier.code}</p>
              </div>
              <button
                onClick={() => setStatementSupplier(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold sticky top-0">
                    <th className="p-2.5">التاريخ</th>
                    <th className="p-2.5">رقم المرجع</th>
                    <th className="p-2.5">النوع والبيان</th>
                    <th className="p-2.5 text-rose-400">مستحق للمورد (+)</th>
                    <th className="p-2.5 text-emerald-400">سداد للمورد (-)</th>
                    <th className="p-2.5">الرصيد النهائي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingStatement ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">جاري تحميل المعاملات...</td>
                    </tr>
                  ) : statementLedger.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">لا توجد معاملات سابقة لهذا المورد</td>
                    </tr>
                  ) : (
                    statementLedger.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="p-2.5 font-mono">{row.date}</td>
                        <td className="p-2.5 font-mono font-bold text-rose-600">{row.refNo}</td>
                        <td className="p-2.5 font-semibold text-slate-800">{row.description}</td>
                        <td className="p-2.5 font-bold text-rose-700">
                          {row.credit > 0 ? fmt(row.credit) : "-"}
                        </td>
                        <td className="p-2.5 font-bold text-emerald-700">
                          {row.debit > 0 ? fmt(row.debit) : "-"}
                        </td>
                        <td className="p-2.5 font-black text-slate-900">
                          {fmt(row.balanceAfter)} {currencySymbol}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t pt-3 mt-4 space-y-3 shrink-0">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-600">إجمالي الدين المستحق للمورد:</span>
                <span className="text-base font-black text-rose-700">
                  {fmt(parseFloat(statementSupplier.balance || "0"))} {currencySymbol}
                </span>
              </div>
              <PrintButton
                tone="blue"
                label="طباعة كشف الحساب"
                className="w-full"
                options={{
                  title: "كشف حساب مورد",
                  subtitle: "بيان حركة التوريدات والمدفوعات ورصيد الدين",
                  meta: [
                    { label: "اسم المورد", value: statementSupplier.name },
                    { label: "الكود", value: statementSupplier.code },
                    { label: "الهاتف", value: statementSupplier.phone || "-" },
                    { label: "عدد الحركات", value: String(statementLedger.length) },
                  ],
                  columns: [
                    { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                    { header: "التاريخ", align: "center", render: (r) => r.date },
                    { header: "رقم المرجع", render: (r) => r.refNo },
                    { header: "النوع والبيان", render: (r) => `${r.type} — ${r.description}` },
                    { header: "مستحق للمورد", align: "left", render: (r) => (r.credit > 0 ? num(r.credit) : "-") },
                    { header: "مدفوع له", align: "left", render: (r) => (r.debit > 0 ? num(r.debit) : "-") },
                    { header: "الرصيد", align: "left", render: (r) => num(r.balanceAfter) },
                  ],
                  rows: statementLedger,
                  summary: [
                    { label: "إجمالي التوريدات", value: num(statementLedger.reduce((a: number, r: any) => a + r.credit, 0)), tone: "debit" },
                    { label: "إجمالي المدفوع", value: num(statementLedger.reduce((a: number, r: any) => a + r.debit, 0)), tone: "credit" },
                    { label: "الدين المستحق", value: num(statementSupplier.balance), highlight: true },
                  ],
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
