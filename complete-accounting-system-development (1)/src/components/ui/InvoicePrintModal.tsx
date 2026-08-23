"use client";

import React from "react";
import { X, Printer, Building2, Download, CheckCircle } from "lucide-react";
import { fmt } from "@/lib/format";

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
  items: any[];
  settings: any;
  type?: "sale" | "purchase";
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  isOpen,
  onClose,
  invoice,
  items,
  settings,
  type = "sale",
}) => {
  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const isSale = type === "sale";
  const title = isSale ? "فاتورة مبيعات ضريبية" : "فاتورة مشتريات وتوريد";
  const partnerTitle = isSale ? "بيانات العميل (المشتري)" : "بيانات المورد (البائع)";
  const partnerName = isSale ? invoice.customerName : invoice.supplierName;
  const partnerPhone = isSale ? invoice.customerPhone : invoice.supplierPhone;
  const partnerAddress = isSale ? invoice.customerAddress : invoice.supplierAddress;
  const partnerTax = isSale ? invoice.customerTaxNumber : invoice.supplierTaxNumber;

  const currency = settings?.currencySymbol || "ج.م";

  return (
    <div className="print-modal-root fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-0 overflow-hidden">
      <div className="bg-white shadow-2xl w-screen h-screen flex flex-col min-h-0 overflow-hidden">
        {/* Full-screen preview toolbar (hidden on paper) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 sm:px-5 py-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
              معاينة الطباعة
            </span>
            <span className="text-sm text-slate-500 font-semibold">
              رقم الفاتورة: {invoice.invoiceNumber || invoice.billNumber}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الفاتورة</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* A4 preview canvas */}
        <div className="no-print-background flex-1 min-h-0 overflow-y-auto bg-slate-300/70 p-2 sm:p-5">
        {/* PRINTABLE AREA */}
        <div
          id="invoice-printable-content"
          className="browser-print-document print-document print-card invoice-document mx-auto w-full max-w-[210mm] min-h-[297mm] bg-white p-5 sm:p-[10mm] text-slate-800 text-sm shadow-2xl"
        >
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-6 mb-6">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xl mb-1">
                <Building2 className="w-6 h-6 text-blue-600 no-print" />
                <span>{settings?.companyName || "شركة النماء للتجارة والخدمات"}</span>
              </div>
              <p className="text-xs text-slate-600">{settings?.companyAddress}</p>
              <p className="text-xs text-slate-600">هاتف: {settings?.companyPhone} | البريد: {settings?.companyEmail}</p>
              <p className="text-xs text-slate-600">الرقم الضريبي للشركة: {settings?.taxNumber || "349-882-901"}</p>
            </div>

            <div className="text-left dir-ltr">
              <div className="inline-block bg-slate-900 text-white font-extrabold px-4 py-1.5 rounded-lg text-sm mb-2">
                {title}
              </div>
              <p className="text-xs font-bold text-slate-800">
                # {invoice.invoiceNumber || invoice.billNumber}
              </p>
              <p className="text-xs text-slate-500">تاريخ الإصدار: {invoice.issueDate}</p>
              {invoice.dueDate && (
                <p className="text-xs text-slate-500">تاريخ الاستحقاق: {invoice.dueDate}</p>
              )}
            </div>
          </div>

          {/* Partner Info Box */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
            <div>
              <p className="text-xs font-bold text-slate-500 mb-1">{partnerTitle}</p>
              <p className="font-extrabold text-slate-900 text-base">{partnerName}</p>
              {partnerPhone && <p className="text-xs text-slate-600 mt-1">الهاتف: {partnerPhone}</p>}
              {partnerAddress && <p className="text-xs text-slate-600">العنوان: {partnerAddress}</p>}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 mb-1">معلومات السداد</p>
              <p className="text-xs text-slate-700 font-semibold">
                الحالة:{" "}
                <span
                  className={
                    invoice.status === "paid"
                      ? "text-emerald-700 font-bold"
                      : invoice.status === "partial"
                      ? "text-amber-700 font-bold"
                      : "text-rose-700 font-bold"
                  }
                >
                  {invoice.status === "paid"
                    ? "مسددة بالكامل"
                    : invoice.status === "partial"
                    ? "مسددة جزئياً"
                    : "غير مسددة"}
                </span>
              </p>
              {partnerTax && <p className="text-xs text-slate-600 mt-1">الرقم الضريبي: {partnerTax}</p>}
            </div>
          </div>

          {/* Line Items Table */}
          <table className="invoice-table w-full text-right border-collapse mb-6">
            <thead>
              <tr className="bg-slate-900 text-white text-xs">
                <th className="p-2.5 rounded-r-lg">#</th>
                <th className="p-2.5">الوصف / البيان</th>
                <th className="p-2.5 text-center">الكمية</th>
                <th className="p-2.5 text-center">سعر الوحدة ({currency})</th>
                <th className="p-2.5 text-left rounded-l-lg">الإجمالي ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {items.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-2.5 font-bold text-slate-500">{idx + 1}</td>
                  <td className="p-2.5 font-semibold text-slate-800">{item.itemDescription}</td>
                  <td className="p-2.5 text-center font-semibold">{parseFloat(item.quantity).toFixed(2)}</td>
                  <td className="p-2.5 text-center font-semibold">{fmt(parseFloat(item.unitPrice))}</td>
                  <td className="p-2.5 text-left font-bold text-slate-900">{fmt(parseFloat(item.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Summary */}
          <div className="print-summary print-avoid-break flex justify-between items-start gap-6 border-t border-slate-200 pt-4">
            <div className="w-1/2">
              {invoice.notes && (
                <div className="bg-amber-50/60 p-3 rounded-lg border border-amber-200 text-xs text-slate-700">
                  <p className="font-bold text-amber-900 mb-0.5">ملاحظات الفاتورة:</p>
                  <p>{invoice.notes}</p>
                </div>
              )}
            </div>

            <div className="w-1/2 space-y-1.5 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>المجموع الفرعي:</span>
                <span className="font-bold">{fmt(parseFloat(invoice.subtotal))} {currency}</span>
              </div>
              {parseFloat(invoice.discountAmount) > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100 text-rose-600">
                  <span>الخصم الممنوح:</span>
                  <span className="font-bold">- {fmt(parseFloat(invoice.discountAmount))} {currency}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>ضريبة القيمة المضافة ({invoice.taxRate || 14}%):</span>
                <span className="font-bold">{fmt(parseFloat(invoice.taxAmount))} {currency}</span>
              </div>
              <div className="flex justify-between py-2 text-base font-extrabold text-slate-900 border-t-2 border-slate-800">
                <span>الإجمالي النهائي:</span>
                <span className="text-blue-700">{fmt(parseFloat(invoice.totalAmount))} {currency}</span>
              </div>
              <div className="flex justify-between py-1 bg-emerald-50 px-2 rounded font-bold text-emerald-800">
                <span>المبلغ المدفوع:</span>
                <span>{fmt(parseFloat(invoice.paidAmount))} {currency}</span>
              </div>
              <div className="flex justify-between py-1 bg-rose-50 px-2 rounded font-bold text-rose-800">
                <span>المبلغ المتبقي:</span>
                <span>{fmt(parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount))} {currency}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="print-signatures print-avoid-break mt-12 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-center text-xs text-slate-600">
            <div>
              <p className="font-bold text-slate-800 mb-8">إعداد وتجهيز</p>
              <p className="text-slate-400">.......................</p>
            </div>
            <div>
              <p className="font-bold text-slate-800 mb-8">يعتمد / الإدارة المالية</p>
              <p className="text-slate-400">.......................</p>
            </div>
            <div>
              <p className="font-bold text-slate-800 mb-8">توقيع المستلم</p>
              <p className="text-slate-400">.......................</p>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
