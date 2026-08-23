import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuryTransactions } from "@/db/schema";

export async function GET() {
  try {
    const allTx = await db.select().from(treasuryTransactions);

    let customerCollections = 0;
    let supplierPayments = 0;
    let expensePayments = 0;
    let payrollPayments = 0;
    let advancesPaid = 0;
    let otherDeposits = 0;
    let otherWithdrawals = 0;

    allTx.forEach((tx) => {
      const amt = parseFloat(tx.amount || "0");
      if (tx.category === "customer_payment") customerCollections += amt;
      else if (tx.category === "supplier_payment") supplierPayments += amt;
      else if (tx.category === "expense") expensePayments += amt;
      else if (tx.category === "payroll") payrollPayments += amt;
      else if (tx.category === "advance") advancesPaid += amt;
      else if (tx.type === "deposit") otherDeposits += amt;
      else if (tx.type === "withdrawal") otherWithdrawals += amt;
    });

    const operatingCashIn = customerCollections + otherDeposits;
    const operatingCashOut = supplierPayments + expensePayments + payrollPayments + advancesPaid + otherWithdrawals;
    const netOperatingCashFlow = operatingCashIn - operatingCashOut;

    return NextResponse.json({
      success: true,
      data: {
        customerCollections,
        otherDeposits,
        operatingCashIn,
        supplierPayments,
        expensePayments,
        payrollPayments,
        advancesPaid,
        otherWithdrawals,
        operatingCashOut,
        netOperatingCashFlow,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
