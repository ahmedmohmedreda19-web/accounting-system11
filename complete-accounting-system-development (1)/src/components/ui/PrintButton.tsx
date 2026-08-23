"use client";

import React from "react";
import { Printer } from "lucide-react";
import type { PrintOptions } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";

type Tone = "slate" | "blue" | "indigo" | "rose" | "emerald" | "dark";

const TONES: Record<Tone, string> = {
  slate: "bg-slate-100 hover:bg-slate-200 text-slate-700",
  blue: "bg-blue-600 hover:bg-blue-700 text-white",
  indigo: "bg-indigo-50 hover:bg-indigo-100 text-indigo-700",
  rose: "bg-rose-50 hover:bg-rose-100 text-rose-700",
  emerald: "bg-emerald-50 hover:bg-emerald-100 text-emerald-700",
  dark: "bg-slate-900 hover:bg-slate-800 text-white",
};

/** Opens the in-app print PREVIEW (never prints directly). */
export function PrintButton({
  options,
  label = "طباعة",
  tone = "slate",
  size = "sm",
  title,
  className = "",
}: {
  options: PrintOptions;
  label?: string;
  tone?: Tone;
  size?: "sm" | "xs" | "icon";
  title?: string;
  className?: string;
}) {
  const sizeCls =
    size === "icon"
      ? "p-1.5 rounded-lg"
      : size === "xs"
      ? "px-2.5 py-1 rounded-lg text-[11px] gap-1"
      : "px-3.5 py-2 rounded-xl text-xs gap-1.5";

  return (
    <button
      type="button"
      title={title || `${label} (معاينة قبل الطباعة)`}
      onClick={() => requestPreview(options)}
      className={`no-print inline-flex items-center justify-center font-bold transition ${TONES[tone]} ${sizeCls} ${className}`}
    >
      <Printer className={size === "icon" ? "w-3.5 h-3.5" : "w-4 h-4"} />
      {size !== "icon" && <span>{label}</span>}
    </button>
  );
}
