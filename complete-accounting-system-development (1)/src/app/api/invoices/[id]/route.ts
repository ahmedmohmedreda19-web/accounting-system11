import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, invoiceItems, customers, treasuries, treasuryTransactions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const invId = Number(id);

    const invArr = await db
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        customerId: invoices.customerId,
        customerName: customers.name,
        customerPhone: customers.phone,
        customerAddress: customers.address,
        customerTaxNumber: customers.taxNumber,
        type: invoices.type,
        issueDate: invoices.issueDate,
        dueDate: invoices.dueDate,
        subtotal: invoices.subtotal,
        taxRate: invoices.taxRate,
        taxAmount: invoices.taxAmount,
        discountAmount: invoices.discountAmount,
        totalAmount: invoices.totalAmount,
        paidAmount: invoices.paidAmount,
        status: invoices.status,
        treasuryId: invoices.treasuryId,
        notes: invoices.notes,
        createdAt: invoices.createdAt,
      })
      .from(invoices)
      .innerJoin(customers, eq(invoices.customerId, customers.id))
      .where(eq(invoices.id, invId));

    if (!invArr.length) {
      return NextResponse.json({ success: false, error: "الفاتورة غير موجودة" }, { status: 404 });
    }

    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invId));

    return NextResponse.json({
      success: true,
      invoice: invArr[0],
      items,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const invoiceId = Number(id);
    const invoiceList = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
    const invoice = invoiceList[0];
    if (!invoice) return NextResponse.json({ success: false, error: "الفاتورة غير موجودة" }, { status: 404 });

    const outstanding = Math.max(0, parseFloat(invoice.totalAmount || "0") - parseFloat(invoice.paidAmount || "0"));
    const customerList = await db.select().from(customers).where(eq(customers.id, invoice.customerId)).limit(1);
    if (customerList[0]) {
      const restoredBalance = Math.max(0, parseFloat(customerList[0].balance || "0") - outstanding);
      await db.update(customers).set({ balance: restoredBalance.toFixed(2) }).where(eq(customers.id, invoice.customerId));
    }
    await db.delete(treasuryTransactions).where(
      and(eq(treasuryTransactions.referenceType, "invoice"), eq(treasuryTransactions.referenceId, invoiceId))
    );
    await db.delete(invoices).where(eq(invoices.id, invoiceId));
    emitRefresh("invoices");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Add partial/full payment to an existing invoice
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const invId = Number(id);
    const body = await req.json();
    const { amount, treasuryId, date, notes } = body;

    const invArr = await db.select().from(invoices).where(eq(invoices.id, invId));
    if (!invArr.length) {
      return NextResponse.json({ success: false, error: "الفاتورة غير موجودة" }, { status: 404 });
    }

    const invoice = invArr[0];
    const numAmt = parseFloat(amount);
    const currentPaid = parseFloat(invoice.paidAmount || "0");
    const total = parseFloat(invoice.totalAmount || "0");
    const remaining = total - currentPaid;

    if (numAmt <= 0 || numAmt > remaining) {
      return NextResponse.json({ success: false, error: "المبلغ المدفوع يتجاوز الرصيد المتبقي بالفاتورة" }, { status: 400 });
    }

    const newPaid = currentPaid + numAmt;
    let newStatus = invoice.status;
    if (newPaid >= total) {
      newStatus = "paid";
    } else if (newPaid > 0) {
      newStatus = "partial";
    }

    // Update invoice
    await db
      .update(invoices)
      .set({ paidAmount: newPaid.toFixed(2), status: newStatus })
      .where(eq(invoices.id, invId));

    // Update customer balance (reduce balance owed by numAmt)
    const custArr = await db.select().from(customers).where(eq(customers.id, invoice.customerId));
    if (custArr.length > 0) {
      const cust = custArr[0];
      const newCustBal = Math.max(0, parseFloat(cust.balance || "0") - numAmt);
      await db.update(customers).set({ balance: newCustBal.toFixed(2) }).where(eq(customers.id, cust.id));
    }

    // Update treasury
    if (treasuryId) {
      const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
      if (trArr.length > 0) {
        const tr = trArr[0];
        const newTrBal = parseFloat(tr.balance || "0") + numAmt;
        await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

        const txCount = await db.select().from(treasuryTransactions);
        await db.insert(treasuryTransactions).values({
          txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
          treasuryId: tr.id,
          type: "deposit",
          amount: numAmt.toFixed(2),
          date: date || new Date().toISOString().split("T")[0],
          category: "customer_payment",
          referenceType: "invoice",
          referenceId: invId,
          description: `دفعة سداد فاتورة رقم ${invoice.invoiceNumber} (${notes || ""})`,
          balanceAfter: newTrBal.toFixed(2),
        });
      }
    }

    emitRefresh("invoices");
    return NextResponse.json({ success: true, message: "تم تسجيل الدفعة بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
