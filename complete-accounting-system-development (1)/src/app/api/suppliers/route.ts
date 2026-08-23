import { NextResponse } from "next/server";
import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(suppliers).orderBy(desc(suppliers.id));
    return NextResponse.json({ success: true, suppliers: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const countArr = await db.select().from(suppliers);
    const code = body.code || `SUP-${String(countArr.length + 1).padStart(3, "0")}`;

    const inserted = await db
      .insert(suppliers)
      .values({
        code,
        name: body.name,
        phone: body.phone || null,
        email: body.email || null,
        address: body.address || null,
        taxNumber: body.taxNumber || null,
        balance: body.initialBalance ? String(body.initialBalance) : "0.00",
        notes: body.notes || null,
      })
      .returning();

    emitRefresh("suppliers");
    return NextResponse.json({ success: true, supplier: inserted[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, phone, email, address, taxNumber, notes } = body;

    const updated = await db
      .update(suppliers)
      .set({
        name,
        phone,
        email,
        address,
        taxNumber,
        notes,
      })
      .where(eq(suppliers.id, Number(id)))
      .returning();

    emitRefresh("suppliers");
    return NextResponse.json({ success: true, supplier: updated[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db.delete(suppliers).where(eq(suppliers.id, Number(id))).returning({ id: suppliers.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "المورد غير موجود" }, { status: 404 });
    emitRefresh("suppliers");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
