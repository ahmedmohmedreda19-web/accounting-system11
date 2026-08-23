"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eye, Printer, X, Loader2 } from "lucide-react";
import { getPrintHtml, type PrintOptions } from "@/lib/printTable";
import { PRINT_PREVIEW_EVENT } from "@/lib/printPreview";

export const PrintPreview: React.FC<{ options: PrintOptions; onClose: () => void }> = ({
  options,
  onClose,
}) => {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPrintHtml(options)
      .then((h) => {
        if (active) {
          setHtml(h);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [options]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const doPrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  };

  const orientation =
    options.orientation ?? (options.columns.length >= 7 ? "landscape" : "portrait");
  const margin = options.pageMarginMm ?? (options.compact ? 5 : 7);

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-0"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white shadow-2xl w-screen h-screen flex flex-col min-h-0 overflow-hidden">
        {/* Compact full-screen toolbar */}
        <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 text-sm leading-tight truncate">
                معاينة الطباعة — {options.title}
              </h3>
              <p className="text-[11px] text-slate-500">
                A4 {orientation === "landscape" ? "عرضي" : "طولي"} • هوامش آمنة {margin} مم • العرض 100%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={doPrint}
              disabled={loading}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-3 sm:px-5 py-2 rounded-xl text-xs transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">طباعة الآن</span>
              <span className="sm:hidden">طباعة</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition"
              title="إغلاق المعاينة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Full-viewport document preview */}
        <div className="flex-1 min-h-0 bg-slate-300/70 p-1 sm:p-3 overflow-hidden">
          {loading ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-xs font-bold">جاري تجهيز صفحة A4...</p>
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              title="print-preview"
              srcDoc={html}
              className="w-full h-full bg-white border border-slate-400/40 shadow-2xl"
            />
          )}
        </div>
      </div>
    </div>
  );
};

/** Global listener: renders the preview whenever requestPreview() is called. */
export const PrintPreviewHost: React.FC = () => {
  const [options, setOptions] = useState<PrintOptions | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<PrintOptions>).detail;
      if (detail) setOptions(detail);
    };
    window.addEventListener(PRINT_PREVIEW_EVENT, handler);
    return () => window.removeEventListener(PRINT_PREVIEW_EVENT, handler);
  }, []);

  if (!options) return null;
  return <PrintPreview options={options} onClose={() => setOptions(null)} />;
};
