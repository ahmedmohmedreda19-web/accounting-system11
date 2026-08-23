import { NextResponse } from "next/server";
import { db } from "@/db";
import { inventoryItems } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const items = await db.select().from(inventoryItems).orderBy(asc(inventoryItems.code));
    const totalQty = items.reduce((a, i) => a + parseFloat(i.quantity || "0"), 0);
    const totalValue = items.reduce((a, i) => a + parseFloat(i.quantity || "0") * parseFloat(i.unitPrice || "0"), 0);
    const lowStock = items.filter(
      (i) => parseFloat(i.minQuantity || "0") > 0 && parseFloat(i.quantity || "0") <= parseFloat(i.minQuantity || "0")
    ).length;
    return NextResponse.json({ success: true, items, totalQty, totalValue, lowStock });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim();
    const name = String(body.name || "").trim();
    if (!code || !name) {
      return NextResponse.json({ success: false, error: "كود الصنف واسمه مطلوبان" }, { status: 400 });
    }

    const dup = await db.select().from(inventoryItems).where(eq(inventoryItems.code, code)).limit(1);
    if (dup[0]) return NextResponse.json({ success: false, error: "الكود مستخدم بالفعل" }, { status: 409 });

    const [inserted] = await db
      .insert(inventoryItems)
      .values({
        code,
        name,
        category: String(body.category || "عام"),
        type: body.type === "asset" ? "asset" : "stock",
        unit: String(body.unit || "قطعة"),
        quantity: String(parseFloat(body.quantity || "0") || 0),
        minQuantity: String(parseFloat(body.minQuantity || "0") || 0),
        unitPrice: String(parseFloat(body.unitPrice || "0") || 0),
        location: String(body.location || ""),
        condition: String(body.condition || "جيد"),
        notes: body.notes || null,
      })
      .returning();

    emitRefresh("inventory");
    return NextResponse.json({ success: true, item: inserted });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return NextResponse.json({ success: false, error: "معرف الصنف مطلوب" }, { status: 400 });

    const [updated] = await db
      .update(inventoryItems)
      .set({
        code: String(body.code || "").trim(),
        name: String(body.name || "").trim(),
        category: String(body.category || "عام"),
        type: body.type === "asset" ? "asset" : "stock",
        unit: String(body.unit || "قطعة"),
        quantity: String(parseFloat(body.quantity || "0") || 0),
        minQuantity: String(parseFloat(body.minQuantity || "0") || 0),
        unitPrice: String(parseFloat(body.unitPrice || "0") || 0),
        location: String(body.location || ""),
        condition: String(body.condition || "جيد"),
        notes: body.notes || null,
        updatedAt: new Date(),
      })
      .where(eq(inventoryItems.id, id))
      .returning();

    if (!updated) return NextResponse.json({ success: false, error: "الصنف غير موجود" }, { status: 404 });
    emitRefresh("inventory");
    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db.delete(inventoryItems).where(eq(inventoryItems.id, Number(id))).returning({ id: inventoryItems.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "الصنف غير موجود" }, { status: 404 });
    emitRefresh("inventory");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
