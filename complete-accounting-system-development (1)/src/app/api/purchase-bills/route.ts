import { NextResponse } from "next/server";
import { db } from "@/db";
import { purchaseBills, purchaseBillItems, suppliers, treasuries, treasuryTransactions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db
      .select({
        id: purchaseBills.id,
        billNumber: purchaseBills.billNumber,
        supplierId: purchaseBills.supplierId,
        supplierName: suppliers.name,
        type: purchaseBills.type,
        issueDate: purchaseBills.issueDate,
        dueDate: purchaseBills.dueDate,
        subtotal: purchaseBills.subtotal,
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
      .orderBy(desc(purchaseBills.id));

    return NextResponse.json({ success: true, bills: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { supplierId, treasuryId, issueDate, dueDate, items, taxRate, discountAmount, paidAmount, notes, type } = body;

    const supArr = await db.select().from(suppliers).where(eq(suppliers.id, Number(supplierId)));
    if (!supArr.length) {
      return NextResponse.json({ success: false, error: "المورد غير موجود" }, { status: 404 });
    }

    const supplier = supArr[0];

    let subtotal = 0;
    const itemsData = (items || []).map((item: any) => {
      const q = parseFloat(item.quantity) || 1;
      const p = parseFloat(item.unitPrice) || 0;
      const tot = q * p;
      subtotal += tot;
      return {
        itemDescription: item.itemDescription,
        quantity: q.toFixed(2),
        unitPrice: p.toFixed(2),
        total: tot.toFixed(2),
      };
    });

    const taxR = parseFloat(taxRate || "14.00");
    const disc = parseFloat(discountAmount || "0");
    const taxAmt = ((subtotal - disc) * taxR) / 100;
    const totalAmt = subtotal - disc + taxAmt;
    const paidAmt = parseFloat(paidAmount || "0");

    let status = "unpaid";
    if (paidAmt >= totalAmt && totalAmt > 0) {
      status = "paid";
    } else if (paidAmt > 0) {
      status = "partial";
    }

    const billsCount = await db.select().from(purchaseBills);
    const billNumber = `PUR-${new Date().getFullYear()}-${String(billsCount.length + 1).padStart(4, "0")}`;

    const [newBill] = await db
      .insert(purchaseBills)
      .values({
        billNumber,
        supplierId: Number(supplierId),
        treasuryId: treasuryId ? Number(treasuryId) : null,
        type: type || "purchase",
        issueDate: issueDate || new Date().toISOString().split("T")[0],
        dueDate: dueDate || null,
        subtotal: subtotal.toFixed(2),
        taxRate: taxR.toFixed(2),
        taxAmount: taxAmt.toFixed(2),
        discountAmount: disc.toFixed(2),
        totalAmount: totalAmt.toFixed(2),
        paidAmount: paidAmt.toFixed(2),
        status,
        notes: notes || null,
      })
      .returning();

    if (itemsData.length > 0) {
      await db.insert(purchaseBillItems).values(
        itemsData.map((it: any) => ({
          billId: newBill.id,
          itemDescription: it.itemDescription,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          total: it.total,
        }))
      );
    }

    // Update supplier balance (we owe totalAmt - paidAmt)
    const unpaidAmt = totalAmt - paidAmt;
    const curSupBal = parseFloat(supplier.balance || "0");
    const newSupBal = curSupBal + unpaidAmt;

    await db.update(suppliers).set({ balance: newSupBal.toFixed(2) }).where(eq(suppliers.id, supplier.id));

    // If paid from treasury, deduct amount
    if (paidAmt > 0 && treasuryId) {
      const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
      if (trArr.length > 0) {
        const tr = trArr[0];
        const currentTrBal = parseFloat(tr.balance || "0");
        if (currentTrBal < paidAmt) {
          return NextResponse.json(
            { success: false, error: `الرصيد المتاح في (${tr.name}) لا يكفي لسداد ${paidAmt.toFixed(2)}` },
            { status: 400 }
          );
        }
        const newTrBal = currentTrBal - paidAmt;
        await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

        const txCount = await db.select().from(treasuryTransactions);
        await db.insert(treasuryTransactions).values({
          txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
          treasuryId: tr.id,
          type: "withdrawal",
          amount: paidAmt.toFixed(2),
          date: issueDate || new Date().toISOString().split("T")[0],
          category: "supplier_payment",
          referenceType: "bill",
          referenceId: newBill.id,
          description: `سداد فاتورة مشتريات ${billNumber} للمورد (${supplier.name})`,
          balanceAfter: newTrBal.toFixed(2),
        });
      }
    }

    emitRefresh("purchase-bills");
    return NextResponse.json({ success: true, bill: newBill });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
