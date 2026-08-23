import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, invoiceItems, customers, treasuries, treasuryTransactions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        customerId: invoices.customerId,
        customerName: customers.name,
        type: invoices.type,
        issueDate: invoices.issueDate,
        dueDate: invoices.dueDate,
        subtotal: invoices.subtotal,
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
      .orderBy(desc(invoices.id));

    return NextResponse.json({ success: true, invoices: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { customerId, treasuryId, issueDate, dueDate, items, taxRate, discountAmount, paidAmount, notes, type } = body;

    const custArr = await db.select().from(customers).where(eq(customers.id, Number(customerId)));
    if (!custArr.length) {
      return NextResponse.json({ success: false, error: "العميل غير موجود" }, { status: 404 });
    }

    const customer = custArr[0];

    // Compute subtotal from items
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

    const invoicesCount = await db.select().from(invoices);
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoicesCount.length + 1).padStart(4, "0")}`;

    const [newInvoice] = await db
      .insert(invoices)
      .values({
        invoiceNumber,
        customerId: Number(customerId),
        treasuryId: treasuryId ? Number(treasuryId) : null,
        type: type || "sale",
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

    // Insert items
    if (itemsData.length > 0) {
      await db.insert(invoiceItems).values(
        itemsData.map((it: any) => ({
          invoiceId: newInvoice.id,
          itemDescription: it.itemDescription,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          total: it.total,
        }))
      );
    }

    // Update customer balance (customer owes totalAmt - paidAmt)
    const unpaidBalance = totalAmt - paidAmt;
    const currentCustBal = parseFloat(customer.balance || "0");
    const newCustBal = currentCustBal + unpaidBalance;

    await db
      .update(customers)
      .set({ balance: newCustBal.toFixed(2) })
      .where(eq(customers.id, customer.id));

    // If payment was received and treasury is selected, update treasury
    if (paidAmt > 0 && treasuryId) {
      const treasArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
      if (treasArr.length > 0) {
        const tr = treasArr[0];
        const newTrBal = parseFloat(tr.balance || "0") + paidAmt;
        await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

        const txCount = await db.select().from(treasuryTransactions);
        await db.insert(treasuryTransactions).values({
          txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
          treasuryId: tr.id,
          type: "deposit",
          amount: paidAmt.toFixed(2),
          date: issueDate || new Date().toISOString().split("T")[0],
          category: "customer_payment",
          referenceType: "invoice",
          referenceId: newInvoice.id,
          description: `تحصيل فاتورة مبيعات ${invoiceNumber} من العميل (${customer.name})`,
          balanceAfter: newTrBal.toFixed(2),
        });
      }
    }

    emitRefresh("invoices");
    return NextResponse.json({ success: true, invoice: newInvoice });
  } catch (error: any) {
    console.error("Invoice Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
