export type PartySource =
  | "account"
  | "customer"
  | "supplier"
  | "treasury"
  | "expense_category"
  | "employee";

export type JournalParty = {
  key: string;
  source: PartySource;
  group: string;
  code: string;
  name: string;
  label: string;
  secondary?: string;
};

export const PARTY_GROUPS: { key: PartySource; label: string }[] = [
  { key: "account", label: "دليل الحسابات" },
  { key: "customer", label: "العملاء" },
  { key: "supplier", label: "الموردون" },
  { key: "treasury", label: "الخزائن والبنوك" },
  { key: "expense_category", label: "التكاليف والمصاريف" },
  { key: "employee", label: "الموظفون" },
];

type BuildInput = {
  accounts?: any[];
  customers?: any[];
  suppliers?: any[];
  treasuries?: any[];
  categories?: any[];
  employees?: any[];
};

export function buildJournalParties(input: BuildInput): JournalParty[] {
  const parties: JournalParty[] = [];

  for (const a of input.accounts || []) {
    if (a.isActive === false) continue;
    parties.push({
      key: `account:${a.id}`,
      source: "account",
      group: "دليل الحسابات",
      code: String(a.code || ""),
      name: String(a.name || ""),
      label: `${a.code} — ${a.name}`,
      secondary: a.type || "",
    });
  }

  for (const c of input.customers || []) {
    parties.push({
      key: `customer:${c.id}`,
      source: "customer",
      group: "العملاء",
      code: String(c.code || `CUST-${c.id}`),
      name: `عميل: ${c.name}`,
      label: `${c.code || c.id} — ${c.name}`,
      secondary: c.phone || c.balance || "",
    });
  }

  for (const s of input.suppliers || []) {
    parties.push({
      key: `supplier:${s.id}`,
      source: "supplier",
      group: "الموردون",
      code: String(s.code || `SUP-${s.id}`),
      name: `مورد: ${s.name}`,
      label: `${s.code || s.id} — ${s.name}`,
      secondary: s.phone || s.balance || "",
    });
  }

  for (const t of input.treasuries || []) {
    const kind = t.type === "bank" ? "بنك" : "خزينة";
    parties.push({
      key: `treasury:${t.id}`,
      source: "treasury",
      group: "الخزائن والبنوك",
      code: String(t.code || `TR-${t.id}`),
      name: `${kind}: ${t.name}`,
      label: `${t.code || t.id} — ${t.name}`,
      secondary: t.balance || "",
    });
  }

  for (const cat of input.categories || []) {
    parties.push({
      key: `expense_category:${cat.id}`,
      source: "expense_category",
      group: "التكاليف والمصاريف",
      code: `EXP-CAT-${cat.id}`,
      name: `مصروف: ${cat.name}`,
      label: `EXP-CAT-${cat.id} — ${cat.name}`,
      secondary: cat.type || "",
    });
  }

  for (const e of input.employees || []) {
    parties.push({
      key: `employee:${e.id}`,
      source: "employee",
      group: "الموظفون",
      code: String(e.code || `EMP-${e.id}`),
      name: `موظف: ${e.name}`,
      label: `${e.code || e.id} — ${e.name}`,
      secondary: e.jobTitle || "",
    });
  }

  return parties;
}

export function findPartyByCode(parties: JournalParty[], code: string) {
  return parties.find((p) => p.code === code) || null;
}

export function findPartyByKey(parties: JournalParty[], key: string) {
  return parties.find((p) => p.key === key) || null;
}
