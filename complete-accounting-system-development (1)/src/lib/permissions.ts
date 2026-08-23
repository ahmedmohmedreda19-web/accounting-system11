// Central definition of the app sections and per-user access rules.

export const SECTION_PERMISSIONS = [
  { key: "dashboard", label: "لوحة التحكم" },
  { key: "treasuries", label: "الخزينة والبنوك" },
  { key: "customers", label: "العملاء" },
  { key: "suppliers", label: "الموردون" },
  { key: "invoices", label: "فواتير المبيعات" },
  { key: "purchase-bills", label: "فواتير المشتريات" },
  { key: "inventory", label: "المخزن والأصول" },
  { key: "expenses", label: "التكاليف والمصاريف" },
  { key: "employees", label: "الموظفون والأجور" },
  { key: "journal", label: "قيود اليومية" },
  { key: "reports", label: "التقارير المالية" },
  { key: "settings", label: "الإعدادات" },
] as const;

export type SectionKey = (typeof SECTION_PERMISSIONS)[number]["key"];

export const ALL_SECTION_KEYS: string[] = SECTION_PERMISSIONS.map((s) => s.key);

/** A user can open a tab if they are admin or the section is in their permissions. */
export function canAccess(role: string | undefined, permissions: string[] | undefined, tab: string): boolean {
  if (role === "admin") return true;
  const key = tab === "employees-attendance" ? "employees" : tab;
  return Array.isArray(permissions) ? permissions.includes(key) : false;
}
