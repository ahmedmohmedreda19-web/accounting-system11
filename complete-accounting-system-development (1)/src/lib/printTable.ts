"use client";

export type PrintColumn = {
  header: string;
  align?: "right" | "center" | "left";
  render: (row: any, index: number) => string;
};

export type PrintSummaryItem = {
  label: string;
  value: string;
  highlight?: boolean;
  tone?: "default" | "credit" | "debit";
};

export type PrintOptions = {
  title: string;
  subtitle?: string;
  columns: PrintColumn[];
  rows: any[];
  meta?: { label: string; value: string }[];
  summary?: PrintSummaryItem[];
  /** Defaults to landscape when the document has 7+ columns. */
  orientation?: "portrait" | "landscape";
  footerNote?: string;
  /** Compact single-page layout (smaller fonts/margins, hide signatures). */
  compact?: boolean;
  /** Hide signature block. */
  hideSignatures?: boolean;
  /** Safe A4 margin in millimetres. Defaults to 7 (compact: 5). */
  pageMarginMm?: number;
};

/** Format a number with thousand separators, 2 decimals. */
export function num(value: unknown, decimals = 2): string {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? 0));
  if (!Number.isFinite(n)) return (0).toFixed(decimals);
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let cachedSettings: any = null;
let settingsPromise: Promise<any> | null = null;

async function getSettings() {
  if (cachedSettings) return cachedSettings;
  if (!settingsPromise) {
    settingsPromise = fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.settings || {})
      .catch(() => ({}));
  }
  cachedSettings = await settingsPromise;
  return cachedSettings;
}

function buildHtml(options: PrintOptions, settings: any): string {
  const company = settings?.companyName || "شركة النماء للتجارة والخدمات";
  const address = settings?.companyAddress || "";
  const phone = settings?.companyPhone || "";
  const email = settings?.companyEmail || "";
  const tax = settings?.taxNumber || "";
  const currency = settings?.currencySymbol || "ج.م";
  const today = new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const metaRows = (options.meta || [])
    .map(
      (m) =>
        `<div class="meta-item"><span class="meta-label">${esc(m.label)}</span><span class="meta-value">${esc(m.value)}</span></div>`
    )
    .join("");

  const head = options.columns
    .map((c) => `<th style="text-align:${c.align || "right"}">${esc(c.header)}</th>`)
    .join("");

  const body = options.rows.length
    ? options.rows
        .map((row, i) => {
          const kind = row?.kind || "account";
          const trClass =
            kind === "group" ? "row-group" : kind === "subtotal" ? "row-subtotal" : i % 2 === 1 ? "row-alt" : "";
          return `<tr class="${trClass}">${options.columns
            .map((c) => {
              const raw = c.render(row, i);
              // allow trusted HTML from our own renderers (no user HTML)
              const html = typeof raw === "string" ? raw : esc(raw);
              return `<td style="text-align:${c.align || "right"}">${html}</td>`;
            })
            .join("")}</tr>`;
        })
        .join("")
    : `<tr><td colspan="${options.columns.length}" class="empty">لا توجد بيانات للطباعة</td></tr>`;

  const summaryRows = (options.summary || [])
    .map((s) => {
      const tone = s.tone === "credit" ? "credit" : s.tone === "debit" ? "debit" : "";
      return `<tr class="${s.highlight ? "hl" : ""} ${tone}"><td>${esc(s.label)}</td><td>${esc(
        s.value
      )} ${s.highlight || s.value === "✓" || s.value === "×" ? "" : esc(currency)}</td></tr>`;
    })
    .join("");

  const orientation =
    options.orientation ?? (options.columns.length >= 7 ? "landscape" : "portrait");
  const compact = !!options.compact;
  const hideSignatures = options.hideSignatures ?? compact;
  const pageMarginMm = Math.max(4, Math.min(15, options.pageMarginMm ?? (compact ? 5 : 7)));
  const pageMargin = `${pageMarginMm}mm`;
  const bodyFont = compact ? "8.8px" : "10.5px";
  const thPad = compact ? "4px 3px" : "6px 5px";
  const tdPad = compact ? "3.5px 3px" : "5px";
  const titleMargin = compact ? "6px 0 2px" : "10px 0 3px";
  const titleSize = compact ? "12px" : "14px";
  const signDisplay = hideSignatures ? "none" : "flex";
  const signMargin = compact ? "12px" : "24px";
  const printableHeight = orientation === "landscape"
    ? `calc(210mm - ${pageMarginMm * 2}mm)`
    : `calc(297mm - ${pageMarginMm * 2}mm)`;

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(options.title)}</title>
<style>
  @page { size: A4 ${orientation}; margin: ${pageMargin}; }
  * { box-sizing: border-box; }
  html, body {
    width:100%; min-width:0; min-height:0; margin:0; padding:0; overflow:visible;
    background:#fff; color:#0f172a;
    font-family:'Tajawal','Segoe UI',Tahoma,sans-serif; font-size:${bodyFont};
    print-color-adjust:exact; -webkit-print-color-adjust:exact;
  }
  .print-page { width:100%; max-width:100%; min-height:${printableHeight}; margin:0; display:flex; flex-direction:column; }
  .document-content { width:100%; flex:1 0 auto; }
  .hdr { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:2px solid #0f172a; padding-bottom:${compact ? "5px" : "8px"}; break-inside:avoid; }
  .co { font-size:${compact ? "13px" : "15px"}; font-weight:800; }
  .co-sub { color:#475569; font-size:${compact ? "8.5px" : "9.5px"}; margin-top:2px; line-height:1.45; }
  .doc { text-align:left; flex:0 0 auto; }
  .doc-t { display:inline-block; background:#0f172a; color:#fff; font-weight:800; font-size:${compact ? "9px" : "10px"}; padding:4px 9px; border-radius:5px; }
  .doc-s { color:#475569; font-size:${compact ? "8px" : "9px"}; margin-top:3px; line-height:1.45; }
  .title { text-align:center; margin:${titleMargin}; font-size:${titleSize}; font-weight:800; break-after:avoid; }
  .subtitle { text-align:center; color:#64748b; font-size:${compact ? "8.5px" : "9.5px"}; margin-bottom:${compact ? "5px" : "8px"}; break-after:avoid; }
  .meta { display:flex; flex-wrap:wrap; gap:3px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:${compact ? "5px 7px" : "7px 9px"}; margin-bottom:${compact ? "5px" : "8px"}; break-inside:avoid; }
  .meta-item { font-size:${compact ? "8.5px" : "9.5px"}; }
  .meta-label { color:#64748b; font-weight:700; }
  .meta-value { color:#0f172a; font-weight:800; margin-right:4px; }
  table.data { width:100%; max-width:100%; border-collapse:collapse; table-layout:auto; break-inside:auto; }
  table.data thead { display:table-header-group; }
  table.data tfoot { display:table-footer-group; }
  table.data thead th { background:#0f172a; color:#fff; padding:${thPad}; font-size:${compact ? "8.4px" : "9.4px"}; font-weight:700; white-space:nowrap; }
  table.data tbody td { padding:${tdPad}; border-bottom:1px solid #e2e8f0; font-size:${compact ? "8.4px" : "9.4px"}; vertical-align:middle; overflow-wrap:anywhere; }
  table.data tr { break-inside:avoid; page-break-inside:avoid; }
  table.data tbody tr.row-alt { background:#f8fafc; }
  table.data tbody tr.row-group td { background:#e0e7ff; color:#1e3a8a; font-weight:800; border-top:1px solid #c7d2fe; border-bottom:1px solid #c7d2fe; padding-top:4px; padding-bottom:4px; }
  table.data tbody tr.row-subtotal td { background:#f1f5f9; color:#334155; font-weight:700; border-bottom:1px solid #cbd5e1; }
  td.empty { text-align:center; color:#94a3b8; padding:14px; }
  table.sum { width:min(100%, ${compact ? "250px" : "280px"}); margin-left:auto; margin-top:${compact ? "6px" : "10px"}; border-collapse:collapse; break-inside:avoid; page-break-inside:avoid; }
  table.sum td { padding:${compact ? "3px 6px" : "4px 8px"}; font-size:${compact ? "8.5px" : "9.5px"}; border-bottom:1px solid #e2e8f0; }
  table.sum td:first-child { color:#475569; font-weight:700; }
  table.sum td:last-child { text-align:left; font-weight:800; white-space:nowrap; }
  table.sum tr.hl td { border-top:2px solid #0f172a; font-size:${compact ? "10px" : "11px"}; font-weight:800; color:#1d4ed8; }
  table.sum tr.credit td:last-child { color:#047857; }
  table.sum tr.debit td:last-child { color:#b91c1c; }
  .note { margin-top:${compact ? "5px" : "8px"}; background:#fffbeb; border:1px solid #fde68a; color:#78350f; border-radius:5px; padding:${compact ? "4px 7px" : "6px 9px"}; font-size:${compact ? "8px" : "9px"}; line-height:1.4; break-inside:avoid; }
  .sign { display:${signDisplay}; margin-top:${signMargin}; justify-content:space-between; gap:14px; text-align:center; break-inside:avoid; }
  .sign div { flex:1; font-size:9px; color:#334155; }
  .sign b { display:block; color:#0f172a; margin-bottom:18px; }
  .sign span { color:#94a3b8; }
  .foot { margin-top:auto; padding-top:5px; border-top:1px solid #e2e8f0; color:#94a3b8; font-size:8px; display:flex; justify-content:space-between; break-inside:avoid; }
  @media print {
    html, body { width:100% !important; height:auto !important; overflow:visible !important; }
    .print-page { width:100% !important; max-width:none !important; }
    a { color:inherit !important; text-decoration:none !important; }
  }
</style></head>
<body>
<main class="print-page">
<div class="document-content">
  <div class="hdr">
    <div>
      <div class="co">${esc(company)}</div>
      <div class="co-sub">${esc(address)}${phone ? `<br/>هاتف: ${esc(phone)}` : ""}${
    email ? ` &nbsp;•&nbsp; ${esc(email)}` : ""
  }${tax ? `<br/>الرقم الضريبي: ${esc(tax)}` : ""}</div>
    </div>
    <div class="doc">
      <div class="doc-t">${esc(options.title)}</div>
      <div class="doc-s">تاريخ الطباعة: ${esc(today)}</div>
      <div class="doc-s">عدد البنود: ${options.rows.filter((r) => !r?.kind || r.kind === "account").length}</div>
    </div>
  </div>

  <div class="title">${esc(options.title)}</div>
  ${options.subtitle ? `<div class="subtitle">${esc(options.subtitle)}</div>` : ""}
  ${metaRows ? `<div class="meta">${metaRows}</div>` : ""}

  <table class="data">
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>

  ${summaryRows ? `<table class="sum">${summaryRows}</table>` : ""}
  ${options.footerNote ? `<div class="note">${esc(options.footerNote)}</div>` : ""}

  <div class="sign">
    <div><b>إعداد وتجهيز</b><span>.......................</span></div>
    <div><b>المراجعة المالية</b><span>.......................</span></div>
    <div><b>يعتمد / الإدارة</b><span>.......................</span></div>
  </div>
</div>

  <div class="foot"><span>${esc(settings?.appName || "نظام المحاسب الذكي")} - ${esc(company)}</span><span>طُبع بواسطة النظام الآلي</span></div>
</main>
</body></html>`;
}

/** Build the printable HTML (used by the in-app preview). */
export async function getPrintHtml(options: PrintOptions): Promise<string> {
  const settings = await getSettings();
  return buildHtml(options, settings);
}

export async function printTable(options: PrintOptions): Promise<void> {
  const html = await getPrintHtml(options);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.top = "0";
  iframe.style.left = "-10000px";
  iframe.style.width = "1024px";
  iframe.style.height = "768px";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  await new Promise((r) => setTimeout(r, 350));

  try {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  } catch {
    // ignore
  }

  setTimeout(() => iframe.remove(), 1500);
}
