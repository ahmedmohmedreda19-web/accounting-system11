import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuries, treasuryTransactions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { treasuryId, type, amount, date, description, category } = body;

    const treasuryArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
    if (!treasuryArr.length) {
      return NextResponse.json({ success: false, error: "الخزينة غير موجودة" }, { status: 404 });
    }

    const currentTreasury = treasuryArr[0];
    const currentBalance = parseFloat(currentTreasury.balance || "0");
    const numAmount = parseFloat(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ success: false, error: "المبلغ المدخل غير صحيح" }, { status: 400 });
    }

    let newBalance = currentBalance;
    if (type === "deposit") {
      newBalance = currentBalance + numAmount;
    } else if (type === "withdrawal") {
      if (currentBalance < numAmount) {
        return NextResponse.json(
          { success: false, error: `الرصيد المتاح في الخزينة (${currentBalance.toFixed(2)}) لا يكفي لإتمام عملية الصرف` },
          { status: 400 }
        );
      }
      newBalance = currentBalance - numAmount;
    } else {
      return NextResponse.json({ success: false, error: "نوع الحركة غير صحيح" }, { status: 400 });
    }

    // Update treasury balance
    await db
      .update(treasuries)
      .set({ balance: newBalance.toFixed(2) })
      .where(eq(treasuries.id, Number(treasuryId)));

    // Create transaction log
    const txCount = await db.select().from(treasuryTransactions);
    const txNumber = `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`;

    const insertedTx = await db
      .insert(treasuryTransactions)
      .values({
        txNumber,
        treasuryId: Number(treasuryId),
        type,
        amount: numAmount.toFixed(2),
        date: date || new Date().toISOString().split("T")[0],
        category: category || "manual",
        description,
        balanceAfter: newBalance.toFixed(2),
      })
      .returning();

    emitRefresh("treasuries");
    return NextResponse.json({
      success: true,
      transaction: insertedTx[0],
      newBalance: newBalance.toFixed(2),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
