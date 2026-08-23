import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  employeeCustodies,
  custodySettlements,
  employees,
  treasuries,
  treasuryTransactions,
} from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db
      .select({
        id: employeeCustodies.id,
        custodyNumber: employeeCustodies.custodyNumber,
        employeeId: employeeCustodies.employeeId,
        employeeName: employees.name,
        employeeJob: employees.jobTitle,
        treasuryId: employeeCustodies.treasuryId,
        treasuryName: treasuries.name,
        title: employeeCustodies.title,
        amount: employeeCustodies.amount,
        settledAmount: employeeCustodies.settledAmount,
        remainingAmount: employeeCustodies.remainingAmount,
        date: employeeCustodies.date,
        dueDate: employeeCustodies.dueDate,
        status: employeeCustodies.status,
        notes: employeeCustodies.notes,
        createdAt: employeeCustodies.createdAt,
      })
      .from(employeeCustodies)
      .innerJoin(employees, eq(employeeCustodies.employeeId, employees.id))
      .innerJoin(treasuries, eq(employeeCustodies.treasuryId, treasuries.id))
      .orderBy(desc(employeeCustodies.id));

    const withSettlements = await Promise.all(
      list.map(async (c) => {
        const settlements = await db
          .select()
          .from(custodySettlements)
          .where(eq(custodySettlements.custodyId, c.id))
          .orderBy(desc(custodySettlements.id));
        return { ...c, settlements };
      })
    );

    return NextResponse.json({ success: true, custodies: withSettlements });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "create";

    // Create custody
    if (action === "create") {
      const employeeId = Number(body.employeeId);
      const treasuryId = Number(body.treasuryId);
      const amount = parseFloat(body.amount);
      const title = String(body.title || "").trim();
      const date = body.date || new Date().toISOString().split("T")[0];
      const dueDate = body.dueDate || null;
      const notes = body.notes || null;

      if (!employeeId || !treasuryId || !title || !Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json({ success: false, error: "بيانات العهدة غير مكتملة" }, { status: 400 });
      }

      const empArr = await db.select().from(employees).where(eq(employees.id, employeeId)).limit(1);
      const trArr = await db.select().from(treasuries).where(eq(treasuries.id, treasuryId)).limit(1);
      if (!empArr[0]) return NextResponse.json({ success: false, error: "الموظف غير موجود" }, { status: 404 });
      if (!trArr[0]) return NextResponse.json({ success: false, error: "الخزينة غير موجودة" }, { status: 404 });

      const trBal = parseFloat(trArr[0].balance || "0");
      if (trBal < amount) {
        return NextResponse.json(
          { success: false, error: `رصيد الخزينة المتاح (${trBal.toFixed(2)}) لا يكفي لصرف العهدة` },
          { status: 400 }
        );
      }

      const count = await db.select().from(employeeCustodies);
      const custodyNumber = `CST-${new Date().getFullYear()}-${String(count.length + 1).padStart(4, "0")}`;

      const [inserted] = await db
        .insert(employeeCustodies)
        .values({
          custodyNumber,
          employeeId,
          treasuryId,
          title,
          amount: amount.toFixed(2),
          settledAmount: "0.00",
          remainingAmount: amount.toFixed(2),
          date,
          dueDate,
          status: "open",
          notes,
        })
        .returning();

      const newTrBal = trBal - amount;
      await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, treasuryId));

      const txCount = await db.select().from(treasuryTransactions);
      await db.insert(treasuryTransactions).values({
        txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
        treasuryId,
        type: "withdrawal",
        amount: amount.toFixed(2),
        date,
        category: "manual",
        referenceType: "custody",
        referenceId: inserted.id,
        description: `صرف عهدة (${title}) للموظف ${empArr[0].name}`,
        balanceAfter: newTrBal.toFixed(2),
      });

      emitRefresh("custodies");
      return NextResponse.json({ success: true, custody: inserted });
    }

    // Settle custody (expense from custody or return remaining cash)
    if (action === "settle") {
      const custodyId = Number(body.custodyId);
      const amount = parseFloat(body.amount);
      const type = body.type === "return_cash" ? "return_cash" : "expense";
      const description = String(body.description || "").trim();
      const date = body.date || new Date().toISOString().split("T")[0];
      const notes = body.notes || null;
      const returnTreasuryId = body.treasuryId ? Number(body.treasuryId) : null;

      if (!custodyId || !Number.isFinite(amount) || amount <= 0 || !description) {
        return NextResponse.json({ success: false, error: "بيانات التصفية غير مكتملة" }, { status: 400 });
      }

      const cArr = await db.select().from(employeeCustodies).where(eq(employeeCustodies.id, custodyId)).limit(1);
      const custody = cArr[0];
      if (!custody) return NextResponse.json({ success: false, error: "العهدة غير موجودة" }, { status: 404 });
      if (custody.status === "closed") {
        return NextResponse.json({ success: false, error: "العهدة مغلقة بالفعل" }, { status: 400 });
      }

      const remaining = parseFloat(custody.remainingAmount || "0");
      if (amount > remaining + 0.0001) {
        return NextResponse.json(
          { success: false, error: `المبلغ أكبر من المتبقي في العهدة (${remaining.toFixed(2)})` },
          { status: 400 }
        );
      }

      if (type === "return_cash") {
        const trId = returnTreasuryId || custody.treasuryId;
        const trArr = await db.select().from(treasuries).where(eq(treasuries.id, trId)).limit(1);
        if (!trArr[0]) return NextResponse.json({ success: false, error: "خزينة الإرجاع غير موجودة" }, { status: 404 });
        const newBal = parseFloat(trArr[0].balance || "0") + amount;
        await db.update(treasuries).set({ balance: newBal.toFixed(2) }).where(eq(treasuries.id, trId));

        const txCount = await db.select().from(treasuryTransactions);
        await db.insert(treasuryTransactions).values({
          txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
          treasuryId: trId,
          type: "deposit",
          amount: amount.toFixed(2),
          date,
          category: "manual",
          referenceType: "custody",
          referenceId: custody.id,
          description: `استرداد نقدي من عهدة ${custody.custodyNumber}: ${description}`,
          balanceAfter: newBal.toFixed(2),
        });
      }

      const sCount = await db.select().from(custodySettlements);
      const settlementNumber = `CST-S-${new Date().getFullYear()}-${String(sCount.length + 1).padStart(4, "0")}`;

      await db.insert(custodySettlements).values({
        custodyId,
        settlementNumber,
        date,
        amount: amount.toFixed(2),
        type,
        description,
        treasuryId: type === "return_cash" ? returnTreasuryId || custody.treasuryId : null,
        notes,
      });

      const settled = parseFloat(custody.settledAmount || "0") + amount;
      const rem = Math.max(0, parseFloat(custody.amount || "0") - settled);
      const status = rem <= 0.0001 ? "closed" : settled > 0 ? "partial" : "open";

      await db
        .update(employeeCustodies)
        .set({
          settledAmount: settled.toFixed(2),
          remainingAmount: rem.toFixed(2),
          status,
        })
        .where(eq(employeeCustodies.id, custodyId));

      emitRefresh("custodies");
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const cArr = await db.select().from(employeeCustodies).where(eq(employeeCustodies.id, Number(id))).limit(1);
    const custody = cArr[0];
    if (!custody) return NextResponse.json({ success: false, error: "العهدة غير موجودة" }, { status: 404 });

    // restore remaining amount only? restore full original out if no settlements safer for reverse:
    // restore original amount and remove related txs
    const trArr = await db.select().from(treasuries).where(eq(treasuries.id, custody.treasuryId)).limit(1);
    if (trArr[0]) {
      const restored = parseFloat(trArr[0].balance || "0") + parseFloat(custody.amount || "0");
      await db.update(treasuries).set({ balance: restored.toFixed(2) }).where(eq(treasuries.id, custody.treasuryId));
    }

    await db.delete(treasuryTransactions).where(
      and(eq(treasuryTransactions.referenceType, "custody"), eq(treasuryTransactions.referenceId, custody.id))
    );
    await db.delete(employeeCustodies).where(eq(employeeCustodies.id, custody.id));
    emitRefresh("custodies");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
