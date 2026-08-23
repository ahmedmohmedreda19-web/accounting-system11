import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  treasuries,
  customers,
  suppliers,
  invoices,
  purchaseBills,
  expenses,
  payrolls,
  employeeAdvances,
  employeeCustodies,
  journalEntries,
  journalEntryLines,
  chartOfAccounts,
} from "@/db/schema";
import { eq } from "drizzle-orm";

type AccountRow = {
  code: string;
  name: string;
  source: string;
  debit: number;
  credit: number;
  balance: number;
  side: "debit" | "credit";
};

type Group = {
  key: string;
  name: string;
  accounts: AccountRow[];
  subtotalDebit: number;
  subtotalCredit: number;
};

export async function GET() {
  try {
    // ===================== Section aggregates =====================
    const trList = await db.select().from(treasuries);
    const cash = trList.reduce((a, t) => a + parseFloat(t.balance || "0"), 0);

    const custList = await db.select().from(customers);
    const customersBal = custList.reduce((a, c) => a + parseFloat(c.balance || "0"), 0);

    const supList = await db.select().from(suppliers);
    const suppliersBal = supList.reduce((a, s) => a + parseFloat(s.balance || "0"), 0);

    const advList = await db.select().from(employeeAdvances);
    const advancesBal = advList.reduce(
      (a, x) => a + (parseFloat(x.amount || "0") - parseFloat(x.repaidAmount || "0")),
      0
    );

    const cstList = await db.select().from(employeeCustodies);
    const custodiesBal = cstList.reduce((a, c) => a + parseFloat(c.remainingAmount || "0"), 0);

    const invList = await db.select().from(invoices);
    const salesNet = invList
      .filter((i) => i.type === "sale")
      .reduce((a, i) => a + parseFloat(i.subtotal || "0") - parseFloat(i.discountAmount || "0"), 0);
    const salesTax = invList
      .filter((i) => i.type === "sale")
      .reduce((a, i) => a + parseFloat(i.taxAmount || "0"), 0);

    const purList = await db.select().from(purchaseBills);
    const purchasesNet = purList
      .filter((p) => p.type === "purchase")
      .reduce((a, p) => a + parseFloat(p.subtotal || "0") - parseFloat(p.discountAmount || "0"), 0);
    const purchaseTax = purList
      .filter((p) => p.type === "purchase")
      .reduce((a, p) => a + parseFloat(p.taxAmount || "0"), 0);

    const expList = await db.select().from(expenses);
    const opexp = expList.reduce((a, e) => a + parseFloat(e.amount || "0"), 0);

    const payList = await db.select().from(payrolls);
    const salaries = payList
      .filter((p) => p.status === "paid")
      .reduce((a, p) => a + parseFloat(p.netSalary || "0"), 0);

    const vat = salesTax - purchaseTax; // + = payable (credit)

    // ===================== Income & capital =====================
    const netIncome = salesNet - purchasesNet - opexp - salaries;
    const assets = cash + customersBal + advancesBal + custodiesBal;
    const liabilities = suppliersBal + vat;
    const capital = assets - liabilities - netIncome; // contributed capital (plug)

    // ===================== Build the tree =====================
    const mk = (
      code: string,
      name: string,
      source: string,
      amount: number
    ): AccountRow => {
      const debit = amount >= 0 ? amount : 0;
      const credit = amount < 0 ? -amount : 0;
      return { code, name, source, debit, credit, balance: debit - credit, side: amount >= 0 ? "debit" : "credit" };
    };

    const groups: Group[] = [
      {
        key: "assets",
        name: "الأصول",
        accounts: [
          mk("1101", "النقدية — الخزائن والبنوك", "من قسم الخزينة والحسابات البنكية", cash),
          mk("1201", "ذمم العملاء (مستحقات مدينة)", "من قسم العملاء", customersBal),
          mk("1301", "سلف الموظفين (المبالغ القائمة)", "من قسم الموظفين — السلف", advancesBal),
          mk("1401", "عهد الموظفين (الأرصدة القائمة)", "من قسم الموظفين — العهد", custodiesBal),
        ],
        subtotalDebit: 0,
        subtotalCredit: 0,
      },
      {
        key: "liabilities",
        name: "التزامات (حسابات دائنة)",
        accounts: [
          mk("2101", "ذمم الموردين (مستحقات دائنة)", "من قسم الموردين", -suppliersBal),
          mk("2105", "ضريبة القيمة المضافة (الصافي)", "حسب فواتير المبيعات والمشتريات", -vat),
        ],
        subtotalDebit: 0,
        subtotalCredit: 0,
      },
      {
        key: "equity",
        name: "حقوق الملكية",
        accounts: [
          // رأس المال = الأصول − الالتزامات − صافي الدخل (الإيراد والمصروف معروضان تفصيلياً أدناه)
          mk("3101", "رأس المال / الاحتياطي", "محسوب: الأصول − الالتزامات − صافي الدخل", -capital),
        ],
        subtotalDebit: 0,
        subtotalCredit: 0,
      },
      {
        key: "revenue",
        name: "الإيرادات",
        accounts: [mk("4101", "إيرادات المبيعات والخدمات (صافي)", "من فواتير المبيعات", -salesNet)],
        subtotalDebit: 0,
        subtotalCredit: 0,
      },
      {
        key: "expenses",
        name: "المصروفات والتكاليف",
        accounts: [
          mk("5101", "تكلفة المشتريات (صافي)", "من فواتير المشتريات", purchasesNet),
          mk("5201", "المصروفات التشغيلية والإدارية", "من قسم التكاليف والمصاريف", opexp),
          mk("5301", "أجور ومرتبات الموظفين (المصروف)", "من قسم الموظفين — الرواتب", salaries),
        ],
        subtotalDebit: 0,
        subtotalCredit: 0,
      },
    ];

    // subtotals
    for (const g of groups) {
      g.subtotalDebit = g.accounts.reduce((a, x) => a + x.debit, 0);
      g.subtotalCredit = g.accounts.reduce((a, x) => a + x.credit, 0);
    }

    const totalDebit = groups.reduce((a, g) => a + g.subtotalDebit, 0);
    const totalCredit = groups.reduce((a, g) => a + g.subtotalCredit, 0);

    // ===================== Journal postings per account (reference) =====================
    const chart = await db.select().from(chartOfAccounts);
    const journal = await db.select().from(journalEntries);
    const jLines = await db.select().from(journalEntryLines);
    const byEntry = new Map<number, any[]>();
    for (const l of jLines) {
      if (!byEntry.has(l.entryId)) byEntry.set(l.entryId, []);
      byEntry.get(l.entryId)!.push(l);
    }

    const journalByAccount: Record<
      string,
      { code: string; name: string; debit: number; credit: number; entries: number }
    > = {};
    for (const je of journal) {
      const lines = byEntry.get(je.id) || [];
      for (const l of lines) {
        const acc = chart.find((c) => c.code === l.accountCode);
        const rec = (journalByAccount[l.accountCode] ||= {
          code: l.accountCode,
          name: acc?.name || l.accountName,
          debit: 0,
          credit: 0,
          entries: 0,
        });
        rec.debit += parseFloat(l.debit || "0");
        rec.credit += parseFloat(l.credit || "0");
        rec.entries += 1;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        groups,
        totalDebit,
        totalCredit,
        balanced: Math.abs(totalDebit - totalCredit) < 0.01,
        netIncome,
        capital,
        assets,
        liabilities,
        journalByAccount,
        journalTotalDebit: journal.reduce((a, j) => a + parseFloat(j.totalDebit || "0"), 0),
        journalTotalCredit: journal.reduce((a, j) => a + parseFloat(j.totalCredit || "0"), 0),
        journalCount: journal.length,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
