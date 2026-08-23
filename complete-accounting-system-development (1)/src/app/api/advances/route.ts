import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  employeeAdvances,
  advanceInstallments,
  employees,
  treasuries,
  treasuryTransactions,
} from "@/db/schema";
import { and, asc, desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

function addMonths(ym: string, add: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + add, 1);
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

function splitInstallments(total: number, count: number) {
  const base = Math.floor((total / count) * 100) / 100;
  const parts = Array.from({ length: count }, () => base);
  const used = base * count;
  const diff = Math.round((total - used) * 100) / 100;
  parts[count - 1] = Math.round((parts[count - 1] + diff) * 100) / 100;
  return parts;
}

export async function GET() {
  try {
    const list = await db
      .select({
        id: employeeAdvances.id,
        advanceNumber: employeeAdvances.advanceNumber,
        employeeId: employeeAdvances.employeeId,
        employeeName: employees.name,
        employeeJob: employees.jobTitle,
        treasuryId: employeeAdvances.treasuryId,
        treasuryName: treasuries.name,
        amount: employeeAdvances.amount,
        repaidAmount: employeeAdvances.repaidAmount,
        installmentCount: employeeAdvances.installmentCount,
        installmentAmount: employeeAdvances.installmentAmount,
        startMonth: employeeAdvances.startMonth,
        date: employeeAdvances.date,
        status: employeeAdvances.status,
        notes: employeeAdvances.notes,
        createdAt: employeeAdvances.createdAt,
      })
      .from(employeeAdvances)
      .innerJoin(employees, eq(employeeAdvances.employeeId, employees.id))
      .innerJoin(treasuries, eq(employeeAdvances.treasuryId, treasuries.id))
      .orderBy(desc(employeeAdvances.id));

    const withInstallments = await Promise.all(
      list.map(async (adv) => {
        const installments = await db
          .select()
          .from(advanceInstallments)
          .where(eq(advanceInstallments.advanceId, adv.id))
          .orderBy(asc(advanceInstallments.installmentNo));
        const remaining = Math.max(0, parseFloat(adv.amount || "0") - parseFloat(adv.repaidAmount || "0"));
        return { ...adv, installments, remaining };
      })
    );

    return NextResponse.json({ success: true, advances: withInstallments });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const advanceList = await db.select().from(employeeAdvances).where(eq(employeeAdvances.id, Number(id))).limit(1);
    const advance = advanceList[0];
    if (!advance) return NextResponse.json({ success: false, error: "السلفة غير موجودة" }, { status: 404 });

    // restore only remaining unpaid portion? restore full original cash-out
    const treasuryList = await db.select().from(treasuries).where(eq(treasuries.id, advance.treasuryId)).limit(1);
    if (treasuryList[0]) {
      const restoredBalance = parseFloat(treasuryList[0].balance || "0") + parseFloat(advance.amount || "0");
      await db.update(treasuries).set({ balance: restoredBalance.toFixed(2) }).where(eq(treasuries.id, advance.treasuryId));
    }
    await db.delete(treasuryTransactions).where(
      and(eq(treasuryTransactions.referenceType, "advance"), eq(treasuryTransactions.referenceId, advance.id))
    );
    await db.delete(employeeAdvances).where(eq(employeeAdvances.id, advance.id));
    emitRefresh("advances");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { employeeId, treasuryId, amount, date, notes } = body;
    const installmentCount = Math.max(1, parseInt(body.installmentCount || "1", 10) || 1);
    const startMonth = String(body.startMonth || (date || new Date().toISOString().slice(0, 7))).slice(0, 7);

    const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
    if (!trArr.length) {
      return NextResponse.json({ success: false, error: "الخزينة المحددة غير موجودة" }, { status: 404 });
    }

    const tr = trArr[0];
    const numAmt = parseFloat(amount);
    const trBal = parseFloat(tr.balance || "0");

    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      return NextResponse.json({ success: false, error: "مبلغ السلفة غير صحيح" }, { status: 400 });
    }
    if (trBal < numAmt) {
      return NextResponse.json(
        { success: false, error: `رصيد الخزينة المتاح (${trBal.toFixed(2)}) لا يكفي لدفع السلفة` },
        { status: 400 }
      );
    }

    const empArr = await db.select().from(employees).where(eq(employees.id, Number(employeeId)));
    if (!empArr.length) {
      return NextResponse.json({ success: false, error: "الموظف غير موجود" }, { status: 404 });
    }

    const emp = empArr[0];
    const advCount = await db.select().from(employeeAdvances);
    const advanceNumber = `ADV-${new Date().getFullYear()}-${String(advCount.length + 1).padStart(4, "0")}`;
    const parts = splitInstallments(numAmt, installmentCount);
    const installmentAmount = parts[0];

    const [inserted] = await db
      .insert(employeeAdvances)
      .values({
        advanceNumber,
        employeeId: Number(employeeId),
        treasuryId: Number(treasuryId),
        amount: numAmt.toFixed(2),
        repaidAmount: "0.00",
        installmentCount,
        installmentAmount: installmentAmount.toFixed(2),
        startMonth,
        date: date || new Date().toISOString().split("T")[0],
        status: "active",
        notes: notes || null,
      })
      .returning();

    await db.insert(advanceInstallments).values(
      parts.map((amt, idx) => ({
        advanceId: inserted.id,
        installmentNo: idx + 1,
        dueMonth: addMonths(startMonth, idx),
        amount: amt.toFixed(2),
        paidAmount: "0.00",
        status: "pending",
      }))
    );

    const newTrBal = trBal - numAmt;
    await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

    const txCount = await db.select().from(treasuryTransactions);
    await db.insert(treasuryTransactions).values({
      txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
      treasuryId: tr.id,
      type: "withdrawal",
      amount: numAmt.toFixed(2),
      date: date || new Date().toISOString().split("T")[0],
      category: "advance",
      referenceType: "advance",
      referenceId: inserted.id,
      description: `صرف سلفة للموظف (${emp.name}) على ${installmentCount} قسط`,
      balanceAfter: newTrBal.toFixed(2),
    });

    emitRefresh("advances");
    return NextResponse.json({ success: true, advance: inserted });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
