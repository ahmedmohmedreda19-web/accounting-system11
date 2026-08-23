import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  treasuries,
  customers,
  suppliers,
  invoices,
  purchaseBills,
  expenses,
  expenseCategories,
  treasuryTransactions,
  payrolls,
} from "@/db/schema";
import { sql, eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    // 1. Total Liquidity in Treasuries & Banks
    const treasuriesList = await db.select().from(treasuries);
    const totalLiquidity = treasuriesList.reduce((acc, t) => acc + parseFloat(t.balance || "0"), 0);

    // 2. Total Receivables from Customers
    const customersList = await db.select().from(customers);
    const totalReceivables = customersList.reduce((acc, c) => acc + parseFloat(c.balance || "0"), 0);

    // 3. Total Payables to Suppliers
    const suppliersList = await db.select().from(suppliers);
    const totalPayables = suppliersList.reduce((acc, s) => acc + parseFloat(s.balance || "0"), 0);

    // 4. Sales Invoices total
    const allInvoices = await db.select().from(invoices);
    const totalSales = allInvoices.reduce((acc, inv) => acc + parseFloat(inv.totalAmount || "0"), 0);
    const totalCollectedSales = allInvoices.reduce((acc, inv) => acc + parseFloat(inv.paidAmount || "0"), 0);

    // 5. Total Purchases
    const allPurchases = await db.select().from(purchaseBills);
    const totalPurchases = allPurchases.reduce((acc, p) => acc + parseFloat(p.totalAmount || "0"), 0);

    // 6. Total Expenses
    const allExpenses = await db.select().from(expenses);
    const totalExpenses = allExpenses.reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);

    // 7. Total Payrolls paid
    const allPayrolls = await db.select().from(payrolls);
    const totalPayrollsPaid = allPayrolls
      .filter((p) => p.status === "paid")
      .reduce((acc, p) => acc + parseFloat(p.netSalary || "0"), 0);

    // Net Profit calculation
    const netProfit = totalSales - totalPurchases - totalExpenses - totalPayrollsPaid;

    // Recent Transactions
    const recentTx = await db
      .select({
        id: treasuryTransactions.id,
        txNumber: treasuryTransactions.txNumber,
        type: treasuryTransactions.type,
        amount: treasuryTransactions.amount,
        date: treasuryTransactions.date,
        description: treasuryTransactions.description,
        balanceAfter: treasuryTransactions.balanceAfter,
        treasuryName: treasuries.name,
      })
      .from(treasuryTransactions)
      .innerJoin(treasuries, eq(treasuryTransactions.treasuryId, treasuries.id))
      .orderBy(desc(treasuryTransactions.id))
      .limit(8);

    // Category breakdown for expenses
    const categories = await db.select().from(expenseCategories);
    const expenseByCategory = categories.map((cat) => {
      const catExpenses = allExpenses.filter((e) => e.categoryId === cat.id);
      const total = catExpenses.reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);
      return {
        id: cat.id,
        name: cat.name,
        budget: parseFloat(cat.monthlyBudget || "0"),
        spent: total,
      };
    });

    // Monthly chart data (Mock/Calculated)
    const chartData = [
      { month: "يناير", sales: totalSales * 0.7, expenses: totalExpenses * 0.6, net: totalSales * 0.7 - totalExpenses * 0.6 },
      { month: "فبراير", sales: totalSales * 0.8, expenses: totalExpenses * 0.75, net: totalSales * 0.8 - totalExpenses * 0.75 },
      { month: "مارس", sales: totalSales * 0.9, expenses: totalExpenses * 0.8, net: totalSales * 0.9 - totalExpenses * 0.8 },
      { month: "أبريل", sales: totalSales * 0.95, expenses: totalExpenses * 0.85, net: totalSales * 0.95 - totalExpenses * 0.85 },
      { month: "مايو", sales: totalSales, expenses: totalExpenses, net: totalSales - totalExpenses },
    ];

    // Overdue/Unpaid invoices
    const unpaidInvoices = allInvoices.filter((i) => i.status === "unpaid" || i.status === "partial");

    return NextResponse.json({
      success: true,
      data: {
        totalLiquidity,
        totalReceivables,
        totalPayables,
        totalSales,
        totalCollectedSales,
        totalPurchases,
        totalExpenses,
        totalPayrollsPaid,
        netProfit,
        treasuriesCount: treasuriesList.length,
        customersCount: customersList.length,
        suppliersCount: suppliersList.length,
        recentTx,
        expenseByCategory,
        chartData,
        unpaidInvoicesCount: unpaidInvoices.length,
      },
    });
  } catch (error: any) {
    console.error("Dashboard Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
