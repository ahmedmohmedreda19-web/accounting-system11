import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, purchaseBills, expenses, payrolls, expenseCategories } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    // 1. Sales Revenues (إيرادات المبيعات)
    const salesList = await db.select().from(invoices);
    const totalSales = salesList
      .filter((i) => i.type === "sale")
      .reduce((acc, i) => acc + parseFloat(i.totalAmount || "0"), 0);

    const totalSalesReturns = salesList
      .filter((i) => i.type === "return")
      .reduce((acc, i) => acc + parseFloat(i.totalAmount || "0"), 0);

    const netSales = totalSales - totalSalesReturns;

    // 2. Cost of Goods Sold / Purchases (تكلفة البضاعة المباعة / المشتريات)
    const purchaseList = await db.select().from(purchaseBills);
    const totalPurchases = purchaseList
      .filter((p) => p.type === "purchase")
      .reduce((acc, p) => acc + parseFloat(p.totalAmount || "0"), 0);

    const totalPurchaseReturns = purchaseList
      .filter((p) => p.type === "return")
      .reduce((acc, p) => acc + parseFloat(p.totalAmount || "0"), 0);

    const netPurchases = totalPurchases - totalPurchaseReturns;

    // Direct Costs
    const categories = await db.select().from(expenseCategories);
    const allExpenses = await db.select().from(expenses);

    const directCostCatIds = new Set(categories.filter((c) => c.type === "direct").map((c) => c.id));
    const directExpenses = allExpenses
      .filter((e) => directCostCatIds.has(e.categoryId))
      .reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);

    const totalCostOfGoodsSold = netPurchases + directExpenses;
    const grossProfit = netSales - totalCostOfGoodsSold;

    // 3. Operating & Administrative Expenses
    const operatingExpenses = allExpenses
      .filter((e) => !directCostCatIds.has(e.categoryId))
      .reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);

    // Salaries & Payroll
    const payrollList = await db.select().from(payrolls);
    const totalSalaries = payrollList
      .filter((p) => p.status === "paid")
      .reduce((acc, p) => acc + parseFloat(p.netSalary || "0"), 0);

    const totalOperatingCosts = operatingExpenses + totalSalaries;
    const netProfit = grossProfit - totalOperatingCosts;

    // Detailed Category Breakdown
    const expenseBreakdown = categories.map((cat) => {
      const total = allExpenses
        .filter((e) => e.categoryId === cat.id)
        .reduce((acc, e) => acc + parseFloat(e.amount || "0"), 0);
      return {
        id: cat.id,
        categoryName: cat.name,
        type: cat.type,
        amount: total,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        totalSales,
        totalSalesReturns,
        netSales,
        totalPurchases,
        totalPurchaseReturns,
        netPurchases,
        directExpenses,
        totalCostOfGoodsSold,
        grossProfit,
        operatingExpenses,
        totalSalaries,
        totalOperatingCosts,
        netProfit,
        expenseBreakdown,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
