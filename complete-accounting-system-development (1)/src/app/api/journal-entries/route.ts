import { NextResponse } from "next/server";
import { db } from "@/db";
import { journalEntries, journalEntryLines } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";
import { applyJournalEffects, reverseJournalEffectsByEntryId } from "@/lib/journalEffects";

function parsePartyKey(key?: string | null) {
  if (!key) return { source: null as string | null, id: null as number | null };
  const [source, idRaw] = String(key).split(":");
  const id = Number(idRaw);
  if (!source || !Number.isFinite(id)) return { source: null, id: null };
  return { source, id };
}

export async function GET() {
  try {
    const list = await db.select().from(journalEntries).orderBy(desc(journalEntries.id));

    const entriesWithLines = await Promise.all(
      list.map(async (entry) => {
        const lines = await db.select().from(journalEntryLines).where(eq(journalEntryLines.entryId, entry.id));
        return {
          ...entry,
          lines,
        };
      })
    );

    return NextResponse.json({ success: true, journalEntries: entriesWithLines });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const entryId = Number(id);
    const entryRows = await db.select().from(journalEntries).where(eq(journalEntries.id, entryId)).limit(1);
    const entry = entryRows[0];
    if (!entry) return NextResponse.json({ success: false, error: "القيد غير موجود" }, { status: 404 });

    // Reverse live balances first (customers/suppliers/treasuries)
    await reverseJournalEffectsByEntryId(
      entry.id,
      entry.entryNumber,
      entry.date,
      entry.description
    );

    await db.delete(journalEntries).where(eq(journalEntries.id, entryId));
    emitRefresh("journal");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { date, description, lines } = body;

    let totalDebit = 0;
    let totalCredit = 0;

    const validatedLines = (lines || []).map((l: any) => {
      const d = parseFloat(l.debit || "0") || 0;
      const c = parseFloat(l.credit || "0") || 0;
      totalDebit += d;
      totalCredit += c;

      const fromKey = parsePartyKey(l.partyKey);
      const partySource = l.partySource || fromKey.source;
      const partyId = l.partyId ? Number(l.partyId) : fromKey.id;

      return {
        accountCode: String(l.accountCode || "").trim(),
        accountName: String(l.accountName || "").trim(),
        partySource: partySource || null,
        partyId: partyId || null,
        partyKey: l.partyKey || (partySource && partyId ? `${partySource}:${partyId}` : null),
        debit: d,
        credit: c,
        notes: l.notes || null,
      };
    });

    if (validatedLines.some((l: any) => !l.accountCode || !l.accountName)) {
      return NextResponse.json({ success: false, error: "كل طرف يجب أن يحتوي على حساب/طرف صالح" }, { status: 400 });
    }

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json(
        {
          success: false,
          error: `القيد غير متوازن! إجمالي المدين (${totalDebit.toFixed(2)}) لا يساوي إجمالي الدائن (${totalCredit.toFixed(2)})`,
        },
        { status: 400 }
      );
    }

    if (totalDebit <= 0) {
      return NextResponse.json({ success: false, error: "قيمة القيد يجب أن تكون أكبر من صفر" }, { status: 400 });
    }

    const countArr = await db.select().from(journalEntries);
    const entryNumber = `JV-${new Date().getFullYear()}-${String(countArr.length + 1).padStart(4, "0")}`;
    const entryDate = date || new Date().toISOString().split("T")[0];

    const [inserted] = await db
      .insert(journalEntries)
      .values({
        entryNumber,
        date: entryDate,
        description,
        totalDebit: totalDebit.toFixed(2),
        totalCredit: totalCredit.toFixed(2),
        status: "posted",
      })
      .returning();

    await db.insert(journalEntryLines).values(
      validatedLines.map((vl: any) => ({
        entryId: inserted.id,
        accountCode: vl.accountCode,
        accountName: vl.accountName,
        partySource: vl.partySource,
        partyId: vl.partyId,
        partyKey: vl.partyKey,
        debit: vl.debit.toFixed(2),
        credit: vl.credit.toFixed(2),
        notes: vl.notes,
      }))
    );

    // Apply live effects to customers / suppliers / treasuries
    try {
      await applyJournalEffects(validatedLines, {
        entryId: inserted.id,
        entryNumber,
        date: entryDate,
        description,
      }, 1);
    } catch (effectError: any) {
      // rollback journal if effects fail (e.g. insufficient treasury)
      await db.delete(journalEntries).where(eq(journalEntries.id, inserted.id));
      return NextResponse.json({ success: false, error: effectError.message || "تعذر ترحيل أثر القيد على الأرصدة" }, { status: 400 });
    }

    emitRefresh("journal");
    return NextResponse.json({ success: true, journalEntry: inserted });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
