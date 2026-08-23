import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuries, treasuryTransactions, treasuryTransfers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { fromTreasuryId, toTreasuryId, amount, date, notes } = body;

    const fromId = Number(fromTreasuryId);
    const toId = Number(toTreasuryId);
    const numAmount = parseFloat(amount);

    if (fromId === toId) {
      return NextResponse.json({ success: false, error: "لا يمكن التحويل لنفس الخزينة" }, { status: 400 });
    }

    const fromArr = await db.select().from(treasuries).where(eq(treasuries.id, fromId));
    const toArr = await db.select().from(treasuries).where(eq(treasuries.id, toId));

    if (!fromArr.length || !toArr.length) {
      return NextResponse.json({ success: false, error: "إحدى الخزائن غير موجودة" }, { status: 404 });
    }

    const fromTreasury = fromArr[0];
    const toTreasury = toArr[0];
    const fromBal = parseFloat(fromTreasury.balance || "0");

    if (fromBal < numAmount) {
      return NextResponse.json(
        { success: false, error: `الرصيد المتاح في (${fromTreasury.name}) هو ${fromBal.toFixed(2)} ولا يكفي للتحويل` },
        { status: 400 }
      );
    }

    const newFromBal = fromBal - numAmount;
    const newToBal = parseFloat(toTreasury.balance || "0") + numAmount;

    // Update both treasury balances
    await db.update(treasuries).set({ balance: newFromBal.toFixed(2) }).where(eq(treasuries.id, fromId));
    await db.update(treasuries).set({ balance: newToBal.toFixed(2) }).where(eq(treasuries.id, toId));

    const transferCount = await db.select().from(treasuryTransfers);
    const transferNumber = `TRF-${new Date().getFullYear()}-${String(transferCount.length + 1).padStart(4, "0")}`;

    const txDate = date || new Date().toISOString().split("T")[0];

    // Record transfer record
    await db.insert(treasuryTransfers).values({
      transferNumber,
      fromTreasuryId: fromId,
      toTreasuryId: toId,
      amount: numAmount.toFixed(2),
      date: txDate,
      notes,
    });

    // Record logs
    await db.insert(treasuryTransactions).values([
      {
        txNumber: `TX-${transferNumber}-OUT`,
        treasuryId: fromId,
        type: "transfer_out",
        amount: numAmount.toFixed(2),
        date: txDate,
        category: "transfer",
        referenceType: "transfer",
        description: `تحويل صادرة إلى ${toTreasury.name} (${notes || ""})`,
        balanceAfter: newFromBal.toFixed(2),
      },
      {
        txNumber: `TX-${transferNumber}-IN`,
        treasuryId: toId,
        type: "transfer_in",
        amount: numAmount.toFixed(2),
        date: txDate,
        category: "transfer",
        referenceType: "transfer",
        description: `تحويل واردة من ${fromTreasury.name} (${notes || ""})`,
        balanceAfter: newToBal.toFixed(2),
      },
    ]);

    emitRefresh("treasuries");
    return NextResponse.json({ success: true, message: "تمت عملية التحويل بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
