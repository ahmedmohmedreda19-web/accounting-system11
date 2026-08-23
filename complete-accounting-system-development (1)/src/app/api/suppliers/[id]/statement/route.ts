import { NextResponse } from "next/server";
import { db } from "@/db";
import { suppliers, purchaseBills, journalEntries, journalEntryLines } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supplierId = Number(id);

    const supplierArr = await db.select().from(suppliers).where(eq(suppliers.id, supplierId));
    if (!supplierArr.length) {
      return NextResponse.json({ success: false, error: "المورد غير موجود" }, { status: 404 });
    }

    const supplier = supplierArr[0];
    const bills = await db.select().from(purchaseBills).where(eq(purchaseBills.supplierId, supplierId));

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
      .where(and(eq(journalEntryLines.partySource, "supplier"), eq(journalEntryLines.partyId, supplierId)));

    const movements: Array<{
      id: string;
      date: string;
      refNo: string;
      type: string;
      description: string;
      debit: number;
      credit: number;
    }> = [];

    bills.forEach((bill) => {
      const total = parseFloat(bill.totalAmount || "0");
      if (bill.type === "purchase") {
        movements.push({
          id: `PUR-${bill.id}`,
          date: bill.issueDate,
          refNo: bill.billNumber,
          type: "فاتورة مشتريات",
          description: bill.notes || `فاتورة مشتريات رقم ${bill.billNumber}`,
          credit: total,
          debit: 0,
        });
        const paid = parseFloat(bill.paidAmount || "0");
        if (paid > 0) {
          movements.push({
            id: `PUR-PAY-${bill.id}`,
            date: bill.issueDate,
            refNo: bill.billNumber,
            type: "سداد فاتورة",
            description: `سداد على فاتورة ${bill.billNumber}`,
            credit: 0,
            debit: paid,
          });
        }
      } else {
        movements.push({
          id: `PUR-RET-${bill.id}`,
          date: bill.issueDate,
          refNo: bill.billNumber,
          type: "مرتجع مشتريات",
          description: bill.notes || `مرتجع مشتريات رقم ${bill.billNumber}`,
          credit: 0,
          debit: total,
        });
      }
    });

    journalRows.forEach((row) => {
      // For supplier statement UI: credit increases payable, debit decreases payable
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
      runningBalance += m.credit - m.debit;
      return {
        ...m,
        balanceAfter: runningBalance,
      };
    });

    return NextResponse.json({
      success: true,
      supplier,
      ledger,
      currentBalance: supplier.balance,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
