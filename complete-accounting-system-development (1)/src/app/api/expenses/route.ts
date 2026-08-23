import { NextResponse } from "next/server";
import { db } from "@/db";
import { expenses, expenseCategories, treasuries, treasuryTransactions } from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db
      .select({
        id: expenses.id,
        expenseNumber: expenses.expenseNumber,
        categoryId: expenses.categoryId,
        categoryName: expenseCategories.name,
        categoryType: expenseCategories.type,
        treasuryId: expenses.treasuryId,
        treasuryName: treasuries.name,
        title: expenses.title,
        amount: expenses.amount,
        date: expenses.date,
        paidTo: expenses.paidTo,
        paymentMethod: expenses.paymentMethod,
        receiptRef: expenses.receiptRef,
        notes: expenses.notes,
        createdAt: expenses.createdAt,
      })
      .from(expenses)
      .innerJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
      .innerJoin(treasuries, eq(expenses.treasuryId, treasuries.id))
      .orderBy(desc(expenses.id));

    return NextResponse.json({ success: true, expenses: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const expenseList = await db.select().from(expenses).where(eq(expenses.id, Number(id))).limit(1);
    const expense = expenseList[0];
    if (!expense) return NextResponse.json({ success: false, error: "المصروف غير موجود" }, { status: 404 });

    const treasuryList = await db.select().from(treasuries).where(eq(treasuries.id, expense.treasuryId)).limit(1);
    if (treasuryList[0]) {
      const restoredBalance = parseFloat(treasuryList[0].balance || "0") + parseFloat(expense.amount || "0");
      await db.update(treasuries).set({ balance: restoredBalance.toFixed(2) }).where(eq(treasuries.id, expense.treasuryId));
    }
    await db.delete(treasuryTransactions).where(
      and(eq(treasuryTransactions.referenceType, "expense"), eq(treasuryTransactions.referenceId, expense.id))
    );
    await db.delete(expenses).where(eq(expenses.id, expense.id));
    emitRefresh("expenses");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { categoryId, treasuryId, title, amount, date, paidTo, paymentMethod, receiptRef, notes } = body;

    const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
    if (!trArr.length) {
      return NextResponse.json({ success: false, error: "الخزينة المحددة غير موجودة" }, { status: 404 });
    }

    const tr = trArr[0];
    const numAmt = parseFloat(amount);
    const trBal = parseFloat(tr.balance || "0");

    if (isNaN(numAmt) || numAmt <= 0) {
      return NextResponse.json({ success: false, error: "مبلغ المصروف غير صحيح" }, { status: 400 });
    }

    if (trBal < numAmt) {
      return NextResponse.json(
        { success: false, error: `الرصيد المتاح بالخزينة (${trBal.toFixed(2)}) لا يكفي لصرف هذا المبلغ` },
        { status: 400 }
      );
    }

    const expCount = await db.select().from(expenses);
    const expenseNumber = `EXP-${new Date().getFullYear()}-${String(expCount.length + 1).padStart(4, "0")}`;

    const [inserted] = await db
      .insert(expenses)
      .values({
        expenseNumber,
        categoryId: Number(categoryId),
        treasuryId: Number(treasuryId),
        title,
        amount: numAmt.toFixed(2),
        date: date || new Date().toISOString().split("T")[0],
        paidTo: paidTo || null,
        paymentMethod: paymentMethod || "cash",
        receiptRef: receiptRef || null,
        notes: notes || null,
      })
      .returning();

    // Deduct from treasury
    const newTrBal = trBal - numAmt;
    await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

    // Log transaction
    const txCount = await db.select().from(treasuryTransactions);
    await db.insert(treasuryTransactions).values({
      txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
      treasuryId: tr.id,
      type: "withdrawal",
      amount: numAmt.toFixed(2),
      date: date || new Date().toISOString().split("T")[0],
      category: "expense",
      referenceType: "expense",
      referenceId: inserted.id,
      description: `صرف مصروف: ${title} (${expenseNumber})`,
      balanceAfter: newTrBal.toFixed(2),
    });

    emitRefresh("expenses");
    return NextResponse.json({ success: true, expense: inserted });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
