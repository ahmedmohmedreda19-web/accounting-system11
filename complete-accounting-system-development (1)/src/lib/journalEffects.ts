import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  customers,
  suppliers,
  treasuries,
  treasuryTransactions,
  journalEntryLines,
} from "@/db/schema";

type EffectLine = {
  partySource?: string | null;
  partyId?: number | null;
  partyKey?: string | null;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  notes?: string | null;
};

type JournalMeta = {
  entryId: number;
  entryNumber: string;
  date: string;
  description: string;
};

function parsePartyKey(key?: string | null): { source: string; id: number } | null {
  if (!key) return null;
  const [source, idRaw] = key.split(":");
  const id = Number(idRaw);
  if (!source || !Number.isFinite(id)) return null;
  return { source, id };
}

function resolveParty(line: EffectLine) {
  if (line.partySource && line.partyId) {
    return { source: line.partySource, id: Number(line.partyId) };
  }
  return parsePartyKey(line.partyKey);
}

/**
 * Apply journal effects to live balances.
 * direction = +1 for post, -1 for reverse/delete
 *
 * Customer balance: positive = customer owes us
 *   debit customer  => +balance
 *   credit customer => -balance  (e.g. payment received)
 *
 * Supplier balance: positive = we owe supplier
 *   credit supplier => +balance
 *   debit supplier  => -balance  (e.g. we paid them)
 *
 * Treasury balance: cash/bank available
 *   debit treasury  => +balance  (receipt/deposit)
 *   credit treasury => -balance  (payment/withdrawal)
 */
export async function applyJournalEffects(
  lines: EffectLine[],
  meta: JournalMeta,
  direction: 1 | -1 = 1
) {
  for (const line of lines) {
    const party = resolveParty(line);
    if (!party) continue;

    const debit = Number(line.debit) || 0;
    const credit = Number(line.credit) || 0;
    if (debit <= 0 && credit <= 0) continue;

    if (party.source === "customer") {
      const rows = await db.select().from(customers).where(eq(customers.id, party.id)).limit(1);
      const cust = rows[0];
      if (!cust) continue;
      // direction * (debit - credit)
      const delta = direction * (debit - credit);
      const next = parseFloat(cust.balance || "0") + delta;
      await db
        .update(customers)
        .set({ balance: next.toFixed(2) })
        .where(eq(customers.id, party.id));
      continue;
    }

    if (party.source === "supplier") {
      const rows = await db.select().from(suppliers).where(eq(suppliers.id, party.id)).limit(1);
      const sup = rows[0];
      if (!sup) continue;
      // direction * (credit - debit)
      const delta = direction * (credit - debit);
      const next = parseFloat(sup.balance || "0") + delta;
      await db
        .update(suppliers)
        .set({ balance: next.toFixed(2) })
        .where(eq(suppliers.id, party.id));
      continue;
    }

    if (party.source === "treasury") {
      const rows = await db.select().from(treasuries).where(eq(treasuries.id, party.id)).limit(1);
      const tr = rows[0];
      if (!tr) continue;

      // direction * (debit - credit)
      const signedNet = direction * (debit - credit);
      if (Math.abs(signedNet) < 0.00001) continue;

      const current = parseFloat(tr.balance || "0");
      const next = current + signedNet;

      // On post, prevent overdraft on withdrawals
      if (direction === 1 && next < -0.00001) {
        throw new Error(
          `رصيد الخزينة/البنك «${tr.name}» غير كافٍ. المتاح ${current.toFixed(2)} والمطلوب صرفه ${(credit - debit).toFixed(2)}`
        );
      }

      await db
        .update(treasuries)
        .set({ balance: next.toFixed(2) })
        .where(eq(treasuries.id, party.id));

      if (direction === 1) {
        // Create movement log
        const txCount = await db.select().from(treasuryTransactions);
        const isIn = signedNet > 0;
        await db.insert(treasuryTransactions).values({
          txNumber: `TX-JV-${meta.entryNumber}-${party.id}-${txCount.length + 1}`,
          treasuryId: party.id,
          type: isIn ? "deposit" : "withdrawal",
          amount: Math.abs(signedNet).toFixed(2),
          date: meta.date,
          category: "manual",
          referenceType: "journal",
          referenceId: meta.entryId,
          description: `قيد ${meta.entryNumber}: ${meta.description} — ${line.accountName}${line.notes ? ` (${line.notes})` : ""}`,
          balanceAfter: next.toFixed(2),
        });
      } else {
        // Reverse: remove linked treasury transactions for this journal entry + treasury
        await db
          .delete(treasuryTransactions)
          .where(
            and(
              eq(treasuryTransactions.referenceType, "journal"),
              eq(treasuryTransactions.referenceId, meta.entryId),
              eq(treasuryTransactions.treasuryId, party.id)
            )
          );
      }
      continue;
    }

    // expense_category / employee / account: no direct balance table update
    // (expense would double-count treasury if already credited above)
  }
}

export async function reverseJournalEffectsByEntryId(entryId: number, entryNumber: string, date: string, description: string) {
  const lines = await db.select().from(journalEntryLines).where(eq(journalEntryLines.entryId, entryId));
  await applyJournalEffects(
    lines.map((l) => ({
      partySource: l.partySource,
      partyId: l.partyId,
      partyKey: l.partyKey,
      accountCode: l.accountCode,
      accountName: l.accountName,
      debit: parseFloat(l.debit || "0"),
      credit: parseFloat(l.credit || "0"),
      notes: l.notes,
    })),
    { entryId, entryNumber, date, description },
    -1
  );
}
