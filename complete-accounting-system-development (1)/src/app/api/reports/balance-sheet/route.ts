import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuries, customers, suppliers, invoices, purchaseBills, expenses, payrolls } from "@/db/schema";

export async function GET() {
  try {
    // Current Assets
    const treasuriesList = await db.select().from(treasuries);
    const totalCashAndBanks = treasuriesList.reduce((acc, t) => acc + parseFloat(t.balance || "0"), 0);

    const customersList = await db.select().from(customers);
    const totalAccountsReceivable = customersList.reduce((acc, c) => acc + parseFloat(c.balance || "0"), 0);

    const totalAssets = totalCashAndBanks + totalAccountsReceivable;

    // Liabilities
    const suppliersList = await db.select().from(suppliers);
    const totalAccountsPayable = suppliersList.reduce((acc, s) => acc + parseFloat(s.balance || "0"), 0);

    const totalLiabilities = totalAccountsPayable;

    // Equity (Capital + Retained Profits)
    const salesList = await db.select().from(invoices);
    const totalSales = salesList.reduce((acc, i) => acc + parseFloat(i.totalAmount || "0"), 0);

    const purchaseList = await db.select().from(purchaseBills);
    const totalPurchases = purchaseList.reduce((acc, p) => acc + parseFloat(p.totalAmount || "0"), 0);

    const expenseList = await db.select().from(expenses);
    const totalExpenses = expenseList.reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);

    const payrollList = await db.select().from(payrolls);
    const totalSalaries = payrollList
      .filter((p) => p.status === "paid")
      .reduce((acc, p) => acc + parseFloat(p.netSalary || "0"), 0);

    const retainedEarnings = totalSales - totalPurchases - totalExpenses - totalSalaries;
    const initialCapital = totalAssets - totalLiabilities - retainedEarnings;
    const totalEquity = initialCapital + retainedEarnings;

    return NextResponse.json({
      success: true,
      data: {
        assets: {
          cashAndBanks: totalCashAndBanks,
          accountsReceivable: totalAccountsReceivable,
          totalAssets,
        },
        liabilities: {
          accountsPayable: totalAccountsPayable,
          totalLiabilities,
        },
        equity: {
          initialCapital: Math.max(0, initialCapital),
          retainedEarnings,
          totalEquity,
        },
        treasuryDetails: treasuriesList,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
