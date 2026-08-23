"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";

import React, { useState } from "react";
import { Users, Plus, Search, FileText, Phone, MapPin, Receipt, X, Building, Trash2 } from "lucide-react";
import { fmt } from "@/lib/format";

interface CustomersViewProps {
  customers: any[];
  currencySymbol?: string;
  onRefresh: () => void;
  setActiveTab: (tab: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  currencySymbol = "ج.م",
  onRefresh,
  setActiveTab,
}) => {
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [statementCustomer, setStatementCustomer] = useState<any>(null);
  const [statementLedger, setStatementLedger] = useState<any[]>([]);
  const [loadingStatement, setLoadingStatement] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [creditLimit, setCreditLimit] = useState("100000");
  const [initialBalance, setInitialBalance] = useState("0");
  const [notes, setNotes] = useState("");

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search))
  );

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          taxNumber,
          creditLimit,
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

  const handleDeleteCustomer = async (cust: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف العميل «${cust.name}»؟ سيتم حذف فواتيره التابعة أيضاً.`)) return;
    const res = await fetch("/api/customers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cust.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف العميل");
  };

  const openStatement = async (cust: any) => {
    setStatementCustomer(cust);
    setLoadingStatement(true);
    try {
      const res = await fetch(`/api/customers/${cust.id}/statement`);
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

  const totalReceivables = customers.reduce((acc, c) => acc + parseFloat(c.balance || "0"), 0);

  return (
    <div className="space-y-6">
      {/* Header & Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>إدارة حسابات العملاء</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إجمالي المستحقات القائمة للشركة لدى العملاء:{" "}
            <span className="font-bold text-emerald-600 text-sm">
              {totalReceivables.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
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
              placeholder="البحث باسم العميل، الكود، الهاتف..."
              className="pr-9 pl-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <PrintButton
              tone="dark"
              label="طباعة كشف العملاء"
              options={{
                title: "كشف حساب العملاء والمديونيات",
                subtitle: "جميع العملاء مع أرصدتهم المستحقة وحدود الائتمان",
                orientation: "landscape",
                columns: [
                  { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                  { header: "الكود", render: (c) => c.code },
                  { header: "اسم العميل", render: (c) => c.name },
                  { header: "الهاتف", render: (c) => c.phone || "-" },
                  { header: "العنوان", render: (c) => c.address || "-" },
                  { header: "الرقم الضريبي", render: (c) => c.taxNumber || "-" },
                  { header: "حد الائتمان", align: "left", render: (c) => num(c.creditLimit) },
                  { header: "الرصيد المستحق", align: "left", render: (c) => num(c.balance) },
                ],
                rows: filteredCustomers,
                summary: [
                  { label: "عدد العملاء", value: String(filteredCustomers.length), highlight: true },
                  { label: "إجمالي المستحقات", value: num(totalReceivables), tone: "credit" },
                ],
              }}
            />
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>عميل جديد</span>
            </button>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3.5">الكود</th>
                <th className="p-3.5">اسم العميل / الشركة</th>
                <th className="p-3.5">بيانات الاتصال</th>
                <th className="p-3.5">الرقم الضريبي</th>
                <th className="p-3.5">حد الائتمان</th>
                <th className="p-3.5">الرصيد المستحق</th>
                <th className="p-3.5 text-center">خيارات الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">لا يوجد عملاء مطابقين للبحث</td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const bal = parseFloat(cust.balance || "0");
                  return (
                    <tr key={cust.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 font-mono text-slate-500 font-bold">{cust.code}</td>
                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900 text-sm">{cust.name}</div>
                        {cust.address && <div className="text-[11px] text-slate-400">{cust.address}</div>}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1 text-slate-800 dir-ltr text-right">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{cust.phone || "-"}</span>
                        </div>
                        {cust.email && <div className="text-[11px] text-slate-400">{cust.email}</div>}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{cust.taxNumber || "-"}</td>
                      <td className="p-3.5 font-mono">
                        {fmt(parseFloat(cust.creditLimit || "0"))} {currencySymbol}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`font-black text-sm ${
                            bal > 0 ? "text-emerald-600" : bal < 0 ? "text-rose-600" : "text-slate-500"
                          }`}
                        >
                          {bal.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openStatement(cust)}
                            className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-1.5 rounded-lg transition"
                          >
                            <FileText className="w-3.5 h-3.5 text-blue-600" />
                            <span>كشف الحساب</span>
                          </button>
                          <button
                            onClick={() => setActiveTab("invoices")}
                            className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-3 py-1.5 rounded-lg transition"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>إنشاء فاتورة</span>
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(cust)}
                            title="حذف العميل"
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

      {/* Modal 1: Add Customer */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة عميل جديد</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">اسم العميل / الشركة *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: شركة الأفق للتطوير"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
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
                    placeholder="info@client.com"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none dir-ltr text-right"
                  />
                </div>

                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">العنوان والمقر</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="القاهرة - الناصرة - التجمع"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">الرقم الضريبي للعميل</label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="382-991-002"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">حد الائتمان المسموح ({currencySymbol})</label>
                  <input
                    type="number"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">الرصيد الافتتاحي السابق ({currencySymbol})</label>
                  <input
                    type="number"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    placeholder="موجب إذا كان مدين للشركة"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  حفظ العميل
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

      {/* Modal 2: Customer Statement Modal */}
      {statementCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-6 relative max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 mb-4 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  كشف حساب تفصيلي: {statementCustomer.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">الكود: {statementCustomer.code}</p>
              </div>
              <button
                onClick={() => setStatementCustomer(null)}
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
                    <th className="p-2.5 text-emerald-400">مدين (عنا)</th>
                    <th className="p-2.5 text-rose-400">دائن (لنا)</th>
                    <th className="p-2.5">الرصيد المتبقي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingStatement ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">جاري استخراج كشف الحساب...</td>
                    </tr>
                  ) : statementLedger.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">لا توجد معاملات سابقة للعميل</td>
                    </tr>
                  ) : (
                    statementLedger.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="p-2.5 font-mono">{row.date}</td>
                        <td className="p-2.5 font-mono font-bold text-blue-600">{row.refNo}</td>
                        <td className="p-2.5 font-semibold text-slate-800">{row.description}</td>
                        <td className="p-2.5 font-bold text-emerald-700">
                          {row.debit > 0 ? fmt(row.debit) : "-"}
                        </td>
                        <td className="p-2.5 font-bold text-rose-700">
                          {row.credit > 0 ? fmt(row.credit) : "-"}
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
                <span className="font-bold text-slate-600">الرصيد الحالي المستحق:</span>
                <span className="text-base font-black text-emerald-700">
                  {fmt(parseFloat(statementCustomer.balance || "0"))} {currencySymbol}
                </span>
              </div>
              <PrintButton
                tone="blue"
                label="طباعة كشف الحساب"
                className="w-full"
                options={{
                  title: "كشف حساب عميل",
                  subtitle: `بيان حركة المدين والدائن ورصيد العميل`,
                  meta: [
                    { label: "اسم العميل", value: statementCustomer.name },
                    { label: "الكود", value: statementCustomer.code },
                    { label: "الهاتف", value: statementCustomer.phone || "-" },
                    { label: "حد الائتمان", value: `${num(statementCustomer.creditLimit)} ${currencySymbol}` },
                    { label: "عدد الحركات", value: String(statementLedger.length) },
                  ],
                  columns: [
                    { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                    { header: "التاريخ", align: "center", render: (r) => r.date },
                    { header: "رقم المرجع", render: (r) => r.refNo },
                    { header: "النوع والبيان", render: (r) => `${r.type} — ${r.description}` },
                    { header: "مدين (عليه)", align: "left", render: (r) => (r.debit > 0 ? num(r.debit) : "-") },
                    { header: "دائن (له)", align: "left", render: (r) => (r.credit > 0 ? num(r.credit) : "-") },
                    { header: "الرصيد", align: "left", render: (r) => num(r.balanceAfter) },
                  ],
                  rows: statementLedger,
                  summary: [
                    { label: "إجمالي مدين", value: num(statementLedger.reduce((a: number, r: any) => a + r.debit, 0)), tone: "credit" },
                    { label: "إجمالي دائن", value: num(statementLedger.reduce((a: number, r: any) => a + r.credit, 0)), tone: "debit" },
                    { label: "الرصيد المستحق", value: num(statementCustomer.balance), highlight: true },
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
