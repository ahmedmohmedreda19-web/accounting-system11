"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";

import React, { useState } from "react";
import { DollarSign, Plus, Search, Tag, Wallet, FolderPlus, X, Trash2 } from "lucide-react";
import { fmt } from "@/lib/format";

interface ExpensesViewProps {
  expenses: any[];
  categories: any[];
  treasuries: any[];
  currencySymbol?: string;
  onRefresh: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  categories,
  treasuries,
  currencySymbol = "ج.م",
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

  // New Expense Form
  const [categoryId, setCategoryId] = useState("");
  const [treasuryId, setTreasuryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paidTo, setPaidTo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [receiptRef, setReceiptRef] = useState("");
  const [notes, setNotes] = useState("");
  const [expenseError, setExpenseError] = useState("");

  // New Category Form
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState("operating");
  const [catBudget, setCatBudget] = useState("10000");
  const [catDesc, setCatDescription] = useState("");

  const filteredExpenses = expenses.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.expenseNumber.toLowerCase().includes(search.toLowerCase()) ||
      e.categoryName.toLowerCase().includes(search.toLowerCase()) ||
      (e.paidTo && e.paidTo.toLowerCase().includes(search.toLowerCase()))
  );

  const handleDeleteExpense = async (expense: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف المصروف «${expense.title}»؟ سيتم إعادة المبلغ للخزينة.`)) return;
    const res = await fetch("/api/expenses", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: expense.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف المصروف");
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError("");

    if (!categoryId || !treasuryId) {
      setExpenseError("يرجى اختيار تصنيف المصروف والخزينة");
      return;
    }

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          treasuryId,
          title,
          amount,
          date,
          paidTo,
          paymentMethod,
          receiptRef,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const cat = categories.find((c) => String(c.id) === String(categoryId));
        const tr = treasuries.find((t) => String(t.id) === String(treasuryId));
        requestPreview({
          title: "سند صرف مصروف",
          meta: [
            { label: "رقم المصروف", value: data.expense?.expenseNumber || "—" },
            { label: "التاريخ", value: date },
            { label: "التصنيف", value: cat?.name || "—" },
            { label: "الخزينة", value: tr?.name || "—" },
            { label: "المدفوع له", value: paidTo || "—" },
            { label: "رقم المستند", value: receiptRef || "—" },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: "قيمة المصروف", v: parseFloat(amount) || 0 }],
          summary: [{ label: "قيمة المصروف", value: num(amount), tone: "debit", highlight: true }],
          footerNote: `البيان: ${title}`,
        });
        setShowAddExpenseModal(false);
        setTitle("");
        setAmount("");
        setPaidTo("");
        setReceiptRef("");
        onRefresh();
      } else {
        setExpenseError(data.error);
      }
    } catch (err) {
      setExpenseError("حدث خطأ أثناء تسجيل المصروف");
    }
  };

  const handleDeleteCategory = async (category: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف تصنيف «${category.name}»؟ سيتم حذف مصاريفه التابعة.`)) return;
    const res = await fetch("/api/expense-categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: category.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف التصنيف");
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/expense-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName,
          type: catType,
          monthlyBudget: catBudget,
          description: catDesc,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddCategoryModal(false);
        setCatName("");
        setCatDescription("");
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const totalExpensesAmount = expenses.reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-rose-600" />
            <span>إدارة التكاليف والمصروفات التشغيلية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إجمالي المنصرفات المسجلة:{" "}
            <span className="font-bold text-rose-600 text-sm">
              {totalExpensesAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCategoryModal(true)}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl font-bold text-xs transition"
          >
            <FolderPlus className="w-4 h-4 text-blue-600" />
            <span>تصنيف مصروفات جديد</span>
          </button>

          <button
            onClick={() => {
              if (categories.length > 0) setCategoryId(categories[0].id.toString());
              if (treasuries.length > 0) setTreasuryId(treasuries[0].id.toString());
              setShowAddExpenseModal(true);
            }}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل مصروف جديد</span>
          </button>

          <PrintButton
            tone="dark"
            label="طباعة كشف المصاريف"
            options={{
              title: "كشف المصاريف والتكاليف",
              subtitle: "جميع المصاريف المسجلة بالتصنيفات والخزائن",
              orientation: "landscape",
              columns: [
                { header: "رقم المصروف", render: (x) => x.expenseNumber },
                { header: "البيان", render: (x) => x.title },
                { header: "التصنيف", render: (x) => x.categoryName },
                { header: "الخزينة", render: (x) => x.treasuryName },
                { header: "المدفوع له", render: (x) => x.paidTo || "-" },
                { header: "التاريخ", align: "center", render: (x) => x.date },
                { header: "المبلغ", align: "left", render: (x) => num(x.amount) },
              ],
              rows: filteredExpenses,
              summary: [
                { label: "عدد المصاريف", value: String(filteredExpenses.length), highlight: true },
                {
                  label: "إجمالي المنصرف",
                  value: num(filteredExpenses.reduce((a: number, x: any) => a + parseFloat(x.amount || "0"), 0)),
                  tone: "debit",
                },
              ],
            }}
          />
        </div>
      </div>

      {/* Category Budget Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat) => {
          const catExpenses = expenses.filter((e) => e.categoryId === cat.id);
          const spent = catExpenses.reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);
          const budget = parseFloat(cat.monthlyBudget || "0");
          const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

          return (
            <div key={cat.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="font-extrabold text-slate-900 text-sm">{cat.name}</span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      cat.type === "direct"
                        ? "bg-amber-100 text-amber-800"
                        : cat.type === "marketing"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {cat.type === "direct"
                      ? "تكلفة مباشرة"
                      : cat.type === "marketing"
                      ? "تسويق"
                      : "تشغيلي إداري"}
                  </span>
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    title="حذف التصنيف"
                    className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="text-lg font-black text-slate-900 mt-1">
                {fmt(spent)} <span className="text-xs font-normal text-slate-500">{currencySymbol}</span>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>الميزانية: {fmt(budget)} {currencySymbol}</span>
                  <span className="font-bold">{pct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      pct > 90 ? "bg-rose-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="البحث في المصاريف، المدفوع له، أو رقم المستند..."
              className="w-full pr-9 pl-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="p-3.5">رقم المصروف</th>
                <th className="p-3.5">البيان / العنوان</th>
                <th className="p-3.5">التصنيف</th>
                <th className="p-3.5">الخزينة المنصرف منها</th>
                <th className="p-3.5">المدفوع له</th>
                <th className="p-3.5">التاريخ</th>
                <th className="p-3.5">المبلغ</th>
                <th className="p-3.5 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">لا توجد مصاريف مسجلة</td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3.5 font-mono text-slate-500 font-bold">{exp.expenseNumber}</td>
                    <td className="p-3.5 font-bold text-slate-900 text-sm">
                      {exp.title}
                      {exp.receiptRef && (
                        <span className="block text-[11px] text-slate-400 font-normal">
                          مستند رقم: {exp.receiptRef}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800">{exp.categoryName}</td>
                    <td className="p-3.5 text-blue-700 font-bold">{exp.treasuryName}</td>
                    <td className="p-3.5">{exp.paidTo || "-"}</td>
                    <td className="p-3.5 font-mono">{exp.date}</td>
                    <td className="p-3.5 font-black text-rose-600 text-sm">
                      -{parseFloat(exp.amount).toLocaleString("ar-EG", { minimumFractionDigits: 2 })} {currencySymbol}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => handleDeleteExpense(exp)}
                        title="حذف المصروف"
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Add Expense */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">تسجيل مصروف جديد</h3>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {expenseError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {expenseError}
              </div>
            )}

            <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">بيان المصروف *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: فاتورة كهرباء الفرع الرئيسي"
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">تصنيف المصروف *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">الصرف من خزينة *</label>
                  <select
                    value={treasuryId}
                    onChange={(e) => setTreasuryId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                  >
                    {treasuries.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">المبلغ ({currencySymbol}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-rose-600 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الصرف *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">المدفوع له (الجهة)</label>
                  <input
                    type="text"
                    value={paidTo}
                    onChange={(e) => setPaidTo(e.target.value)}
                    placeholder="الشركة المصرية للاتصالات"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">رقم الفاتورة/المستند</label>
                  <input
                    type="text"
                    value={receiptRef}
                    onChange={(e) => setReceiptRef(e.target.value)}
                    placeholder="INV-9921"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  تسجيل وصرف المصروف
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Category */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة تصنيف مصروفات جديد</h3>
              <button onClick={() => setShowAddCategoryModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">اسم التصنيف *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="مثال: صيانة سيارات وتراخيص"
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">نوع التصنيف</label>
                <select
                  value={catType}
                  onChange={(e) => setCatType(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  <option value="operating">مصروفات تشغيلية</option>
                  <option value="direct">تكاليف مباشرة (بضاعة/إنتاج)</option>
                  <option value="admin">مصروفات إدارية وعمومية</option>
                  <option value="marketing">تسويق وإعلانات</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الميزانية التقديرية الشهرية ({currencySymbol})</label>
                <input
                  type="number"
                  value={catBudget}
                  onChange={(e) => setCatBudget(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  حفظ التصنيف
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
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
