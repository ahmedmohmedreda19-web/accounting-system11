"use client";

import React, { useMemo, useState } from "react";
import { Package, Plus, Search, Trash2, X, Pencil, ClipboardList, CheckCircle2, Boxes } from "lucide-react";
import { confirmDialog, showAlert } from "@/components/ui/confirm";
import { PrintButton } from "@/components/ui/PrintButton";
import { fmt } from "@/lib/format";

interface InventoryViewProps {
  items: any[];
  stocktakes: any[];
  currencySymbol?: string;
  currentUser?: { fullName?: string; username?: string } | null;
  onRefresh: () => void;
}

const CATEGORIES = ["إلكترونيات", "أثاث", "أجهزة ومعدات", "أدوات مكتبية", "مواد استهلاكية", "عام"];
const CONDITIONS = ["جديد", "جيد", "مستعمل", "سيئ"];

export const InventoryView: React.FC<InventoryViewProps> = ({
  items = [],
  stocktakes = [],
  currencySymbol = "ج.م",
  currentUser,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<"items" | "stocktakes">("items");
  const [search, setSearch] = useState("");

  // Item form
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("عام");
  const [type, setType] = useState<"stock" | "asset">("stock");
  const [unit, setUnit] = useState("قطعة");
  const [quantity, setQuantity] = useState("0");
  const [minQuantity, setMinQuantity] = useState("0");
  const [unitPrice, setUnitPrice] = useState("0");
  const [location, setLocation] = useState("");
  const [condition, setCondition] = useState("جديد");
  const [notes, setNotes] = useState("");
  const [itemError, setItemError] = useState("");

  // Stocktake
  const [showStocktakeModal, setShowStocktakeModal] = useState(false);
  const [stocktakeDate, setStocktakeDate] = useState(new Date().toISOString().split("T")[0]);
  const [stocktakeNotes, setStocktakeNotes] = useState("");
  const [stocktakeError, setStocktakeError] = useState("");
  const [activeStocktake, setActiveStocktake] = useState<any>(null);
  const [lines, setLines] = useState<Record<number, string>>({});
  const [savingLines, setSavingLines] = useState(false);

  const filteredItems = items.filter((i) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      i.code?.toLowerCase().includes(q) ||
      i.name?.toLowerCase().includes(q) ||
      i.category?.toLowerCase().includes(q) ||
      i.location?.toLowerCase().includes(q)
    );
  });

  const totals = useMemo(() => {
    const totalQty = items.reduce((a, i) => a + parseFloat(i.quantity || "0"), 0);
    const totalValue = items.reduce((a, i) => a + parseFloat(i.quantity || "0") * parseFloat(i.unitPrice || "0"), 0);
    const low = items.filter(
      (i) => parseFloat(i.minQuantity || "0") > 0 && parseFloat(i.quantity || "0") <= parseFloat(i.minQuantity || "0")
    ).length;
    return { totalQty, totalValue, low };
  }, [items]);

  const openAddItem = () => {
    setEditingItem(null);
    setCode("");
    setName("");
    setCategory("عام");
    setType("stock");
    setUnit("قطعة");
    setQuantity("0");
    setMinQuantity("0");
    setUnitPrice("0");
    setLocation("");
    setCondition("جديد");
    setNotes("");
    setItemError("");
    setShowItemModal(true);
  };

  const openEditItem = (item: any) => {
    setEditingItem(item);
    setCode(item.code);
    setName(item.name);
    setCategory(item.category || "عام");
    setType(item.type === "asset" ? "asset" : "stock");
    setUnit(item.unit || "قطعة");
    setQuantity(String(item.quantity ?? "0"));
    setMinQuantity(String(item.minQuantity ?? "0"));
    setUnitPrice(String(item.unitPrice ?? "0"));
    setLocation(item.location || "");
    setCondition(item.condition || "جيد");
    setNotes(item.notes || "");
    setItemError("");
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setItemError("");
    try {
      const res = await fetch("/api/inventory", {
        method: editingItem ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingItem?.id,
          code,
          name,
          category,
          type,
          unit,
          quantity,
          minQuantity,
          unitPrice,
          location,
          condition,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowItemModal(false);
        onRefresh();
      } else {
        setItemError(data.error || "تعذر حفظ الصنف");
      }
    } catch {
      setItemError("حدث خطأ أثناء الحفظ");
    }
  };

  const handleDeleteItem = async (item: any) => {
    if (!(await confirmDialog(`حذف الصنف «${item.name}» (${item.code})؟`))) return;
    const res = await fetch("/api/inventory", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف الصنف");
  };

  const handleCreateStocktake = async (e: React.FormEvent) => {
    e.preventDefault();
    setStocktakeError("");
    try {
      const res = await fetch("/api/inventory/stocktakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          date: stocktakeDate,
          notes: stocktakeNotes,
          createdBy: currentUser?.fullName || currentUser?.username || "",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowStocktakeModal(false);
        setStocktakeNotes("");
        onRefresh();
      } else {
        setStocktakeError(data.error || "تعذر إنشاء الجرد");
      }
    } catch {
      setStocktakeError("حدث خطأ أثناء إنشاء الجرد");
    }
  };

  const openStocktake = (st: any) => {
    setActiveStocktake(st);
    const map: Record<number, string> = {};
    for (const l of st.lines || []) map[Number(l.itemId)] = String(l.actualQty ?? "0");
    setLines(map);
    setStocktakeError("");
  };

  const saveStocktakeLines = async (finalize: boolean) => {
    if (!activeStocktake) return;
    setSavingLines(true);
    setStocktakeError("");
    try {
      const payload = (activeStocktake.lines || []).map((l: any) => ({
        id: l.id,
        actualQty: lines[Number(l.itemId)] ?? String(l.actualQty ?? "0"),
      }));
      const saveRes = await fetch("/api/inventory/stocktakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_lines", stocktakeId: activeStocktake.id, lines: payload }),
      });
      const saveData = await saveRes.json();
      if (!saveData.success) {
        setStocktakeError(saveData.error || "تعذر حفظ الجرد");
        return;
      }
      if (finalize) {
        const finRes = await fetch("/api/inventory/stocktakes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "finalize", stocktakeId: activeStocktake.id }),
        });
        const finData = await finRes.json();
        if (!finData.success) {
          setStocktakeError(finData.error || "تعذر اعتماد الجرد");
          return;
        }
        await showAlert("تم اعتماد الجرد وتحديث كميات المخزن الفعلية بنجاح");
      }
      setActiveStocktake(null);
      onRefresh();
    } catch {
      setStocktakeError("حدث خطأ أثناء حفظ الجرد");
    } finally {
      setSavingLines(false);
    }
  };

  const handleDeleteStocktake = async (st: any) => {
    if (!(await confirmDialog(`حذف الجرد ${st.takeNumber}؟`))) return;
    const res = await fetch("/api/inventory/stocktakes", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: st.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف الجرد");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-600" />
            <span>المخزن والأصول</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            كل موجودات الشركة: لابتوبات، مكاتب، كراسي، أجهزة... مع جرد دوري للمخزن
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              onClick={() => setSubTab("items")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                subTab === "items" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              الأصناف ({items.length})
            </button>
            <button
              onClick={() => setSubTab("stocktakes")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                subTab === "stocktakes" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              الجرد ({stocktakes.length})
            </button>
          </div>

          {subTab === "items" ? (
            <button
              onClick={openAddItem}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة صنف</span>
            </button>
          ) : (
            <button
              onClick={() => setShowStocktakeModal(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
            >
              <ClipboardList className="w-4 h-4" />
              <span>جرد جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">إجمالي الكميات</p>
            <p className="text-lg font-black text-slate-900">{fmt(totals.totalQty)}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">إجمالي قيمة المخزن</p>
            <p className="text-lg font-black text-slate-900">{fmt(totals.totalValue)} {currencySymbol}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">أصناف قاربت على النفاد</p>
            <p className="text-lg font-black text-amber-600">{totals.low}</p>
          </div>
        </div>
      </div>

      {/* ============ ITEMS ============ */}
      {subTab === "items" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم / الكود / التصنيف..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
              />
            </div>
            <PrintButton
              tone="dark"
              size="xs"
              label="طباعة كشف المخزن"
              options={{
                title: "كشف المخزن والأصول",
                subtitle: "كل أصناف الشركة والموجودات مع قيمتها",
                orientation: "landscape",
                columns: [
                  { header: "الكود", render: (i) => i.code },
                  { header: "الصنف", render: (i) => i.name },
                  { header: "التصنيف", render: (i) => i.category },
                  { header: "النوع", align: "center", render: (i) => (i.type === "asset" ? "أصل ثابت" : "مخزني") },
                  { header: "الكمية", align: "center", render: (i) => fmt(i.quantity, 0) },
                  { header: "الحد الأدنى", align: "center", render: (i) => fmt(i.minQuantity, 0) },
                  { header: "سعر الوحدة", align: "left", render: (i) => fmt(i.unitPrice) },
                  { header: "القيمة", align: "left", render: (i) => fmt(parseFloat(i.quantity || "0") * parseFloat(i.unitPrice || "0")) },
                  { header: "آخر جرد", align: "center", render: (i) => i.lastStocktakeDate || "—" },
                  { header: "المكان", render: (i) => i.location || "-" },
                  { header: "الحالة", align: "center", render: (i) => i.condition },
                ],
                rows: filteredItems,
                summary: [
                  { label: "عدد الأصناف", value: String(filteredItems.length), highlight: true },
                  { label: "إجمالي القيمة", value: fmt(filteredItems.reduce((a: number, i: any) => a + parseFloat(i.quantity || "0") * parseFloat(i.unitPrice || "0"), 0)), tone: "debit" },
                ],
              }}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3">الكود</th>
                  <th className="p-3">الصنف</th>
                  <th className="p-3">التصنيف</th>
                  <th className="p-3">النوع</th>
                  <th className="p-3 text-center">الكمية</th>
                  <th className="p-3 text-center">حد أدنى</th>
                  <th className="p-3 text-center">سعر الوحدة</th>
                  <th className="p-3 text-center">القيمة</th>
                  <th className="p-3 text-center">آخر جرد</th>
                  <th className="p-3">المكان</th>
                  <th className="p-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.length === 0 ? (
                  <tr><td colSpan={11} className="p-10 text-center text-slate-400">لا توجد أصناف. أضف أول صنف الآن.</td></tr>
                ) : (
                  filteredItems.map((i) => {
                    const qty = parseFloat(i.quantity || "0");
                    const min = parseFloat(i.minQuantity || "0");
                    const value = qty * parseFloat(i.unitPrice || "0");
                    const low = min > 0 && qty <= min;
                    return (
                      <tr key={i.id} className="hover:bg-slate-50/80">
                        <td className="p-3 font-mono font-extrabold text-emerald-700">{i.code}</td>
                        <td className="p-3 font-bold text-slate-900">{i.name}</td>
                        <td className="p-3 text-slate-600">{i.category}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${i.type === "asset" ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700"}`}>
                            {i.type === "asset" ? "أصل ثابت" : "مخزني"}
                          </span>
                        </td>
                        <td className={`p-3 text-center font-black ${low ? "text-amber-600" : "text-slate-900"}`}>
                          {fmt(qty, 0)}
                          {low && <span className="block text-[9px] text-amber-600 font-bold">منخفض!</span>}
                        </td>
                        <td className="p-3 text-center text-slate-500">{fmt(min, 0)}</td>
                        <td className="p-3 text-center font-mono">{fmt(i.unitPrice)}</td>
                        <td className="p-3 text-center font-black text-slate-900">{fmt(value)} {currencySymbol}</td>
                        <td className="p-3 text-center">
                          {i.lastStocktakeDate ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                              <ClipboardList className="w-3 h-3" />
                              {i.lastStocktakeDate}
                            </span>
                          ) : (
                            <span className="text-slate-300 text-[10px]">— لم يُجرى جرد</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-500">{i.location || "-"}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button onClick={() => openEditItem(i)} className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDeleteItem(i)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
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
      )}

      {/* ============ STOCKTAKES ============ */}
      {subTab === "stocktakes" && (
        <div className="space-y-4">
          {stocktakes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
              <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500">لا توجد جردات بعد</p>
              <p className="text-xs text-slate-400 mt-1">اضغط «جرد جديد» لعمل أول جرد للمخزن</p>
            </div>
          ) : (
            stocktakes.map((st) => (
              <div key={st.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <ClipboardList className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-sm">
                        {st.takeNumber}
                        <span className={`ms-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${st.status === "done" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {st.status === "done" ? "معتمد" : "مسودة"}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">{st.date} • {st.createdBy || "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <div className="text-center">
                      <p className="text-slate-400 text-[10px]">قيمة المخزن</p>
                      <p className="font-black text-slate-900">{fmt(st.totalValue)} {currencySymbol}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-slate-400 text-[10px]">فرق الجرد</p>
                      <p className={`font-black ${parseFloat(st.diffValue || "0") !== 0 ? "text-rose-600" : "text-emerald-600"}`}>
                        {fmt(st.diffValue)} {currencySymbol}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {st.status !== "done" && (
                        <button
                          onClick={() => openStocktake(st)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                        >
                          إكمال الجرد
                        </button>
                      )}
                      <PrintButton
                        size="icon"
                        tone="indigo"
                        title={`طباعة ${st.takeNumber}`}
                        options={{
                          title: `مستند جرد المخزن — ${st.takeNumber}`,
                          subtitle: `تاريخ الجرد: ${st.date} — الحالة: ${st.status === "done" ? "معتمد" : "مسودة"}`,
                          orientation: "landscape",
                          columns: [
                            { header: "الكود", render: (l) => l.itemCode },
                            { header: "الصنف", render: (l) => l.itemName },
                            { header: "الكمية الدفترية", align: "center", render: (l) => fmt(l.bookQty, 0) },
                            { header: "الكمية الفعلية", align: "center", render: (l) => fmt(l.actualQty, 0) },
                            { header: "الفرق", align: "center", render: (l) => fmt(l.diffQty, 0) },
                            { header: "سعر الوحدة", align: "left", render: (l) => fmt(l.unitPrice) },
                            { header: "قيمة الفرق", align: "left", render: (l) => fmt(l.diffValue) },
                          ],
                          rows: st.lines || [],
                          summary: [
                            { label: "قيمة المخزن", value: fmt(st.totalValue) },
                            { label: "فرق الجرد", value: fmt(st.diffValue), tone: "debit" },
                          ],
                        }}
                      />
                      <button onClick={() => handleDeleteStocktake(st)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {(st.lines || []).length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                          <th className="p-2.5">الكود</th>
                          <th className="p-2.5">الصنف</th>
                          <th className="p-2.5 text-center">دفترية</th>
                          <th className="p-2.5 text-center">فعلية</th>
                          <th className="p-2.5 text-center">الفرق</th>
                          <th className="p-2.5 text-left">قيمة الفرق</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {st.lines.map((l: any) => (
                          <tr key={l.id}>
                            <td className="p-2.5 font-mono text-slate-500">{l.itemCode}</td>
                            <td className="p-2.5 font-bold text-slate-900">{l.itemName}</td>
                            <td className="p-2.5 text-center font-bold">{fmt(l.bookQty, 0)}</td>
                            <td className="p-2.5 text-center font-bold">{fmt(l.actualQty, 0)}</td>
                            <td className={`p-2.5 text-center font-black ${parseFloat(l.diffQty || "0") !== 0 ? (parseFloat(l.diffQty) > 0 ? "text-emerald-600" : "text-rose-600") : "text-slate-400"}`}>
                              {parseFloat(l.diffQty || "0") > 0 ? "+" : ""}{fmt(l.diffQty, 0)}
                            </td>
                            <td className="p-2.5 text-left font-bold text-slate-700">{fmt(l.diffValue)} {currencySymbol}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ============ ITEM MODAL ============ */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full my-auto">
            <div className="flex items-center justify-between border-b px-6 pt-5 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">{editingItem ? "تعديل صنف" : "إضافة صنف جديد"}</h3>
              <button onClick={() => setShowItemModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-4 max-h-[70vh] overflow-y-auto">
              {itemError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">{itemError}</div>}
              <form onSubmit={handleSaveItem} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">كود الصنف *</label>
                    <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="IT-001" className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">التصنيف</label>
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">اسم الصنف *</label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="لاب توب Dell / مكتب / كرسي..." className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">نوع الصنف</label>
                    <select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                      <option value="stock">مخزني (يُدار بالكميات)</option>
                      <option value="asset">أصل ثابت (معدات/أثاث)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">وحدة القياس</label>
                    <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                      <option value="قطعة">قطعة</option>
                      <option value="جهاز">جهاز</option>
                      <option value="كرتونة">كرتونة</option>
                      <option value="لتر">لتر</option>
                      <option value="كيلو">كيلو</option>
                      <option value="متر">متر</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">الكمية</label>
                    <input type="number" step="0.01" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">حد أدنى</label>
                    <input type="number" step="0.01" value={minQuantity} onChange={(e) => setMinQuantity(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">سعر الوحدة ({currencySymbol})</label>
                    <input type="number" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">مكان التخزين</label>
                    <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="المخزن الرئيسي / مكتب 1" className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">الحالة</label>
                    <select value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                      {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] font-bold text-slate-600 flex justify-between">
                  <span>القيمة الإجمالية</span>
                  <span className="font-black text-slate-900">{fmt((parseFloat(quantity) || 0) * (parseFloat(unitPrice) || 0))} {currencySymbol}</span>
                </div>
                <div className="pt-2 flex gap-2">
                  <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl">حفظ الصنف</button>
                  <button type="button" onClick={() => setShowItemModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============ STOCKTAKE CREATE MODAL ============ */}
      {showStocktakeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إنشاء جرد جديد</h3>
              <button onClick={() => setShowStocktakeModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {stocktakeError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">{stocktakeError}</div>}
            <form onSubmit={handleCreateStocktake} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">تاريخ الجرد *</label>
                <input required type="date" value={stocktakeDate} onChange={(e) => setStocktakeDate(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">ملاحظات</label>
                <input value={stocktakeNotes} onChange={(e) => setStocktakeNotes(e.target.value)} placeholder="جرد شهري / جرد مفاجئ..." className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
              </div>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-[11px] text-emerald-800 font-bold">
                سيتم إنشاء الجرد بالكميات الدفترية الحالية لـ {items.length} صنف، ثم تدخل الكميات الفعلية بعد العد.
              </div>
              <div className="pt-2 flex gap-2">
                <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl">إنشاء الجرد</button>
                <button type="button" onClick={() => setShowStocktakeModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============ STOCKTAKE EDIT MODAL ============ */}
      {activeStocktake && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-auto flex flex-col max-h-[92vh] min-h-0">
            <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">إكمال جرد — {activeStocktake.takeNumber}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  أدخل الكمية الفعلية لكل صنف بعد العد، ثم اعتمد الجرد لتحديث المخزن
                </p>
              </div>
              <button onClick={() => setActiveStocktake(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="overflow-y-auto px-6 py-4 min-h-0">
              {stocktakeError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">{stocktakeError}</div>}
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3">الصنف</th>
                    <th className="p-3 text-center">الدفترية</th>
                    <th className="p-3 text-center">الفعلية (بعد العد)</th>
                    <th className="p-3 text-center">الفرق</th>
                    <th className="p-3 text-center">قيمة الفرق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(activeStocktake.lines || []).map((l: any) => {
                    const actual = parseFloat(lines[Number(l.itemId)] ?? String(l.actualQty ?? "0")) || 0;
                    const book = parseFloat(l.bookQty || "0");
                    const diff = actual - book;
                    const diffValue = diff * parseFloat(l.unitPrice || "0");
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/80">
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{l.itemName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{l.itemCode} • {l.unit}</div>
                        </td>
                        <td className="p-3 text-center font-bold">{fmt(book, 0)}</td>
                        <td className="p-3 text-center">
                          <input
                            type="number"
                            step="0.01"
                            value={lines[Number(l.itemId)] ?? String(l.actualQty ?? "0")}
                            onChange={(e) => setLines((prev) => ({ ...prev, [Number(l.itemId)]: e.target.value }))}
                            className="w-28 p-2 rounded-lg border border-slate-300 font-mono font-bold text-center outline-none"
                          />
                        </td>
                        <td className={`p-3 text-center font-black ${diff !== 0 ? (diff > 0 ? "text-emerald-600" : "text-rose-600") : "text-slate-400"}`}>
                          {diff > 0 ? "+" : ""}{fmt(diff, 0)}
                        </td>
                        <td className="p-3 text-center font-bold text-slate-700">{fmt(diffValue)} {currencySymbol}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-200 bg-slate-50 rounded-b-2xl px-6 py-3 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-600">
                عدد الأصناف: <b className="text-slate-900">{(activeStocktake.lines || []).length}</b>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => saveStocktakeLines(false)}
                  disabled={savingLines}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-700 font-bold text-xs"
                >
                  حفظ كمسودة
                </button>
                <button
                  onClick={() => saveStocktakeLines(true)}
                  disabled={savingLines}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {savingLines ? "جاري الحفظ..." : "اعتماد الجرد وتحديث المخزن"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
