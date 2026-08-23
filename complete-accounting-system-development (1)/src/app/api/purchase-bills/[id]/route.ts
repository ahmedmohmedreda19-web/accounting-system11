import { NextResponse } from "next/server";
import { db } from "@/db";
import { purchaseBills, purchaseBillItems, suppliers, treasuries, treasuryTransactions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const billId = Number(id);

    const billArr = await db
      .select({
        id: purchaseBills.id,
        billNumber: purchaseBills.billNumber,
        supplierId: purchaseBills.supplierId,
        supplierName: suppliers.name,
        supplierPhone: suppliers.phone,
        supplierAddress: suppliers.address,
        supplierTaxNumber: suppliers.taxNumber,
        type: purchaseBills.type,
        issueDate: purchaseBills.issueDate,
        dueDate: purchaseBills.dueDate,
        subtotal: purchaseBills.subtotal,
        taxRate: purchaseBills.taxRate,
        taxAmount: purchaseBills.taxAmount,
        discountAmount: purchaseBills.discountAmount,
        totalAmount: purchaseBills.totalAmount,
        paidAmount: purchaseBills.paidAmount,
        status: purchaseBills.status,
        treasuryId: purchaseBills.treasuryId,
        notes: purchaseBills.notes,
        createdAt: purchaseBills.createdAt,
      })
      .from(purchaseBills)
      .innerJoin(suppliers, eq(purchaseBills.supplierId, suppliers.id))
      .where(eq(purchaseBills.id, billId));

    if (!billArr.length) {
      return NextResponse.json({ success: false, error: "الفاتورة غير موجودة" }, { status: 404 });
    }

    const items = await db.select().from(purchaseBillItems).where(eq(purchaseBillItems.billId, billId));

    return NextResponse.json({
      success: true,
      bill: billArr[0],
      items,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const billId = Number(id);
    const billList = await db.select().from(purchaseBills).where(eq(purchaseBills.id, billId)).limit(1);
    const bill = billList[0];
    if (!bill) return NextResponse.json({ success: false, error: "فاتورة المشتريات غير موجودة" }, { status: 404 });

    const outstanding = Math.max(0, parseFloat(bill.totalAmount || "0") - parseFloat(bill.paidAmount || "0"));
    const supplierList = await db.select().from(suppliers).where(eq(suppliers.id, bill.supplierId)).limit(1);
    if (supplierList[0]) {
      const restoredBalance = Math.max(0, parseFloat(supplierList[0].balance || "0") - outstanding);
      await db.update(suppliers).set({ balance: restoredBalance.toFixed(2) }).where(eq(suppliers.id, bill.supplierId));
    }
    await db.delete(treasuryTransactions).where(
      and(eq(treasuryTransactions.referenceType, "bill"), eq(treasuryTransactions.referenceId, billId))
    );
    await db.delete(purchaseBills).where(eq(purchaseBills.id, billId));
    emitRefresh("purchase-bills");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Payment for purchase bill
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const billId = Number(id);
    const body = await req.json();
    const { amount, treasuryId, date, notes } = body;

    const billArr = await db.select().from(purchaseBills).where(eq(purchaseBills.id, billId));
    if (!billArr.length) {
      return NextResponse.json({ success: false, error: "الفاتورة غير موجودة" }, { status: 404 });
    }

    const bill = billArr[0];
    const numAmt = parseFloat(amount);
    const currentPaid = parseFloat(bill.paidAmount || "0");
    const total = parseFloat(bill.totalAmount || "0");
    const remaining = total - currentPaid;

    if (numAmt <= 0 || numAmt > remaining) {
      return NextResponse.json({ success: false, error: "المبلغ المدفوع غير صحيح أو يتجاوز المتبقي" }, { status: 400 });
    }

    // Check treasury balance
    const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
    if (!trArr.length) {
      return NextResponse.json({ success: false, error: "اختر خزينة صحيحة للصرف منها" }, { status: 400 });
    }

    const tr = trArr[0];
    const trBal = parseFloat(tr.balance || "0");
    if (trBal < numAmt) {
      return NextResponse.json({ success: false, error: `الرصيد المتاح بالخزينة (${trBal.toFixed(2)}) لا يكفي للصرف` }, { status: 400 });
    }

    const newPaid = currentPaid + numAmt;
    let newStatus = bill.status;
    if (newPaid >= total) {
      newStatus = "paid";
    } else if (newPaid > 0) {
      newStatus = "partial";
    }

    // Update bill
    await db
      .update(purchaseBills)
      .set({ paidAmount: newPaid.toFixed(2), status: newStatus })
      .where(eq(purchaseBills.id, billId));

    // Reduce supplier balance
    const supArr = await db.select().from(suppliers).where(eq(suppliers.id, bill.supplierId));
    if (supArr.length > 0) {
      const sup = supArr[0];
      const newSupBal = Math.max(0, parseFloat(sup.balance || "0") - numAmt);
      await db.update(suppliers).set({ balance: newSupBal.toFixed(2) }).where(eq(suppliers.id, sup.id));
    }

    // Deduct from treasury
    const newTrBal = trBal - numAmt;
    await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

    const txCount = await db.select().from(treasuryTransactions);
    await db.insert(treasuryTransactions).values({
      txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
      treasuryId: tr.id,
      type: "withdrawal",
      amount: numAmt.toFixed(2),
      date: date || new Date().toISOString().split("T")[0],
      category: "supplier_payment",
      referenceType: "bill",
      referenceId: billId,
      description: `سداد للمورد عن فاتورة مشتريات رقم ${bill.billNumber} (${notes || ""})`,
      balanceAfter: newTrBal.toFixed(2),
    });

    emitRefresh("purchase-bills");
    return NextResponse.json({ success: true, message: "تم تسجيل عملية الصرف للمورد بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
