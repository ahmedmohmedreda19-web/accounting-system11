import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuries, treasuryTransactions, treasuryTransfers, invoices, purchaseBills, expenses, employeeAdvances, payrolls } from "@/db/schema";
import { and, desc, eq, or } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(treasuries).orderBy(desc(treasuries.id));
    return NextResponse.json({ success: true, treasuries: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const treasuryId = Number(id);
    const treasuryList = await db.select().from(treasuries).where(eq(treasuries.id, treasuryId)).limit(1);
    if (!treasuryList[0]) return NextResponse.json({ success: false, error: "الخزينة غير موجودة" }, { status: 404 });

    await db.transaction(async (tx) => {
      await tx.update(invoices).set({ treasuryId: null }).where(eq(invoices.treasuryId, treasuryId));
      await tx.update(purchaseBills).set({ treasuryId: null }).where(eq(purchaseBills.treasuryId, treasuryId));
      await tx.update(payrolls).set({ treasuryId: null }).where(eq(payrolls.treasuryId, treasuryId));
      await tx.delete(expenses).where(eq(expenses.treasuryId, treasuryId));
      await tx.delete(employeeAdvances).where(eq(employeeAdvances.treasuryId, treasuryId));
      await tx.delete(treasuryTransfers).where(
        or(eq(treasuryTransfers.fromTreasuryId, treasuryId), eq(treasuryTransfers.toTreasuryId, treasuryId))
      );
      await tx.delete(treasuryTransactions).where(eq(treasuryTransactions.treasuryId, treasuryId));
      await tx.delete(treasuries).where(eq(treasuries.id, treasuryId));
    });

    emitRefresh("treasuries");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const countTreasuries = await db.select().from(treasuries);
    const code = body.type === "bank" ? `BNK-00${countTreasuries.length + 1}` : `TR-00${countTreasuries.length + 1}`;

    const inserted = await db
      .insert(treasuries)
      .values({
        code: body.code || code,
        name: body.name,
        type: body.type || "cash",
        accountNumber: body.accountNumber || null,
        bankName: body.bankName || null,
        balance: body.initialBalance ? String(body.initialBalance) : "0.00",
        isDefault: body.isDefault || false,
        notes: body.notes || null,
      })
      .returning();

    emitRefresh("treasuries");
    return NextResponse.json({ success: true, treasury: inserted[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
