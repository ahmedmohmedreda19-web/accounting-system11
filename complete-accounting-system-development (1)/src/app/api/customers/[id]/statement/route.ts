import { NextResponse } from "next/server";
import { db } from "@/db";
import { customers, invoices, journalEntries, journalEntryLines } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const customerId = Number(id);

    const customerArr = await db.select().from(customers).where(eq(customers.id, customerId));
    if (!customerArr.length) {
      return NextResponse.json({ success: false, error: "العميل غير موجود" }, { status: 404 });
    }

    const customer = customerArr[0];
    const customerInvoices = await db.select().from(invoices).where(eq(invoices.customerId, customerId));

    const journalRows = await db
      .select({
        lineId: journalEntryLines.id,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        notes: journalEntryLines.notes,
        entryNumber: journalEntries.entryNumber,
        date: journalEntries.date,
        description: journalEntries.description,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.entryId, journalEntries.id))
      .where(and(eq(journalEntryLines.partySource, "customer"), eq(journalEntryLines.partyId, customerId)));

    const movements: Array<{
      id: string;
      date: string;
      refNo: string;
      type: string;
      description: string;
      debit: number;
      credit: number;
    }> = [];

    // Invoices: only the invoice total as debit (payments come from journal / paid movement separately)
    customerInvoices.forEach((inv) => {
      const total = parseFloat(inv.totalAmount || "0");
      if (inv.type === "sale") {
        movements.push({
          id: `INV-${inv.id}`,
          date: inv.issueDate,
          refNo: inv.invoiceNumber,
          type: "فاتورة مبيعات",
          description: inv.notes || `فاتورة مبيعات رقم ${inv.invoiceNumber}`,
          debit: total,
          credit: 0,
        });
        // If paid amount exists and no separate journal expected historically, keep paid as credit for legacy data
        const paid = parseFloat(inv.paidAmount || "0");
        if (paid > 0) {
          movements.push({
            id: `INV-PAY-${inv.id}`,
            date: inv.issueDate,
            refNo: inv.invoiceNumber,
            type: "تحصيل فاتورة",
            description: `تحصيل على فاتورة ${inv.invoiceNumber}`,
            debit: 0,
            credit: paid,
          });
        }
      } else {
        movements.push({
          id: `INV-RET-${inv.id}`,
          date: inv.issueDate,
          refNo: inv.invoiceNumber,
          type: "مرتجع مبيعات",
          description: inv.notes || `مرتجع مبيعات رقم ${inv.invoiceNumber}`,
          debit: 0,
          credit: total,
        });
      }
    });

    journalRows.forEach((row) => {
      movements.push({
        id: `JV-L-${row.lineId}`,
        date: row.date,
        refNo: row.entryNumber,
        type: "قيد يومية",
        description: row.notes || row.description,
        debit: parseFloat(row.debit || "0"),
        credit: parseFloat(row.credit || "0"),
      });
    });

    movements.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningBalance = 0;
    const ledger = movements.map((m) => {
      runningBalance += m.debit - m.credit;
      return {
        ...m,
        balanceAfter: runningBalance,
      };
    });

    return NextResponse.json({
      success: true,
      customer,
      ledger,
      currentBalance: customer.balance,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
