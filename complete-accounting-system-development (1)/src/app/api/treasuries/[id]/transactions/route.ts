import { NextResponse } from "next/server";
import { db } from "@/db";
import { treasuries, treasuryTransactions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const treasuryId = Number(id);

    const treasuryList = await db.select().from(treasuries).where(eq(treasuries.id, treasuryId));
    if (!treasuryList.length) {
      return NextResponse.json({ success: false, error: "الخزينة غير موجودة" }, { status: 404 });
    }

    const txs = await db
      .select()
      .from(treasuryTransactions)
      .where(eq(treasuryTransactions.treasuryId, treasuryId))
      .orderBy(desc(treasuryTransactions.id));

    return NextResponse.json({
      success: true,
      treasury: treasuryList[0],
      transactions: txs,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
