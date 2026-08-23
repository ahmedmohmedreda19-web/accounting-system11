import { NextResponse } from "next/server";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(customers).orderBy(desc(customers.id));
    return NextResponse.json({ success: true, customers: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const countArr = await db.select().from(customers);
    const code = body.code || `CUST-${String(countArr.length + 1).padStart(3, "0")}`;

    const inserted = await db
      .insert(customers)
      .values({
        code,
        name: body.name,
        phone: body.phone || null,
        email: body.email || null,
        address: body.address || null,
        taxNumber: body.taxNumber || null,
        creditLimit: body.creditLimit ? String(body.creditLimit) : "0.00",
        balance: body.initialBalance ? String(body.initialBalance) : "0.00",
        notes: body.notes || null,
      })
      .returning();

    emitRefresh("customers");
    return NextResponse.json({ success: true, customer: inserted[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, phone, email, address, taxNumber, creditLimit, notes } = body;

    const updated = await db
      .update(customers)
      .set({
        name,
        phone,
        email,
        address,
        taxNumber,
        creditLimit: creditLimit ? String(creditLimit) : "0.00",
        notes,
      })
      .where(eq(customers.id, Number(id)))
      .returning();

    emitRefresh("customers");
    return NextResponse.json({ success: true, customer: updated[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db.delete(customers).where(eq(customers.id, Number(id))).returning({ id: customers.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "العميل غير موجود" }, { status: 404 });
    emitRefresh("customers");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
