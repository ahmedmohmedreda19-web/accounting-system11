import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  inventoryStocktakes,
  inventoryStocktakeLines,
  inventoryItems,
} from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(inventoryStocktakes).orderBy(desc(inventoryStocktakes.id));
    const withLines = await Promise.all(
      list.map(async (st) => {
        const lines = await db
          .select({
            id: inventoryStocktakeLines.id,
            itemId: inventoryStocktakeLines.itemId,
            itemCode: inventoryItems.code,
            itemName: inventoryItems.name,
            unit: inventoryItems.unit,
            bookQty: inventoryStocktakeLines.bookQty,
            actualQty: inventoryStocktakeLines.actualQty,
            diffQty: inventoryStocktakeLines.diffQty,
            unitPrice: inventoryStocktakeLines.unitPrice,
            diffValue: inventoryStocktakeLines.diffValue,
          })
          .from(inventoryStocktakeLines)
          .innerJoin(inventoryItems, eq(inventoryStocktakeLines.itemId, inventoryItems.id))
          .where(eq(inventoryStocktakeLines.stocktakeId, st.id));
        return { ...st, lines };
      })
    );
    return NextResponse.json({ success: true, stocktakes: withLines });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "create";

    // Create a draft stocktake from current book quantities
    if (action === "create") {
      const date = String(body.date || new Date().toISOString().split("T")[0]);
      const items = await db.select().from(inventoryItems);
      if (items.length === 0) {
        return NextResponse.json({ success: false, error: "لا توجد أصناف في المخزن لعمل جرد" }, { status: 400 });
      }

      const count = await db.select().from(inventoryStocktakes);
      const takeNumber = `ST-${new Date().getFullYear()}-${String(count.length + 1).padStart(3, "0")}`;

      const totalValue = items.reduce((a, i) => a + parseFloat(i.quantity || "0") * parseFloat(i.unitPrice || "0"), 0);

      const [inserted] = await db
        .insert(inventoryStocktakes)
        .values({
          takeNumber,
          date,
          status: "draft",
          totalValue: totalValue.toFixed(2),
          diffValue: "0.00",
          notes: body.notes || null,
          createdBy: String(body.createdBy || ""),
        })
        .returning();

      if (items.length > 0) {
        await db.insert(inventoryStocktakeLines).values(
          items.map((i) => ({
            stocktakeId: inserted.id,
            itemId: i.id,
            bookQty: String(parseFloat(i.quantity || "0") || 0),
            actualQty: String(parseFloat(i.quantity || "0") || 0),
            diffQty: "0.00",
            unitPrice: String(parseFloat(i.unitPrice || "0") || 0),
            diffValue: "0.00",
          }))
        );
      }

      emitRefresh("inventory");
      return NextResponse.json({ success: true, stocktake: inserted });
    }

    // Save lines (update actual quantities) then finalize
    if (action === "save_lines") {
      const stocktakeId = Number(body.stocktakeId);
      const lines = Array.isArray(body.lines) ? body.lines : [];
      const stArr = await db.select().from(inventoryStocktakes).where(eq(inventoryStocktakes.id, stocktakeId)).limit(1);
      const st = stArr[0];
      if (!st) return NextResponse.json({ success: false, error: "الجرد غير موجود" }, { status: 404 });
      if (st.status === "done") return NextResponse.json({ success: false, error: "الجرد معتمد بالفعل" }, { status: 400 });

      let totalDiff = 0;
      for (const l of lines) {
        const lineId = Number(l.id);
        const actual = parseFloat(l.actualQty || "0") || 0;
        const lineArr = await db
          .select()
          .from(inventoryStocktakeLines)
          .where(eq(inventoryStocktakeLines.id, lineId))
          .limit(1);
        const line = lineArr[0];
        if (!line) continue;
        const book = parseFloat(line.bookQty || "0");
        const diff = actual - book;
        const diffValue = diff * parseFloat(line.unitPrice || "0");
        totalDiff += diffValue;
        await db
          .update(inventoryStocktakeLines)
          .set({
            actualQty: actual.toFixed(2),
            diffQty: diff.toFixed(2),
            diffValue: diffValue.toFixed(2),
          })
          .where(eq(inventoryStocktakeLines.id, lineId));
      }

      await db
        .update(inventoryStocktakes)
        .set({ diffValue: totalDiff.toFixed(2) })
        .where(eq(inventoryStocktakes.id, stocktakeId));

      emitRefresh("inventory");
      return NextResponse.json({ success: true, diffValue: totalDiff });
    }

    // Finalize: apply actual quantities to items
    if (action === "finalize") {
      const stocktakeId = Number(body.stocktakeId);
      const stArr = await db.select().from(inventoryStocktakes).where(eq(inventoryStocktakes.id, stocktakeId)).limit(1);
      const st = stArr[0];
      if (!st) return NextResponse.json({ success: false, error: "الجرد غير موجود" }, { status: 404 });
      if (st.status === "done") return NextResponse.json({ success: false, error: "الجرد معتمد بالفعل" }, { status: 400 });

      const lines = await db.select().from(inventoryStocktakeLines).where(eq(inventoryStocktakeLines.stocktakeId, stocktakeId));
      for (const l of lines) {
        const actual = parseFloat(l.actualQty || "0") || 0;
        await db
          .update(inventoryItems)
          .set({
            quantity: actual.toFixed(2),
            // تسجيل تاريخ آخر جرد لهذا الصنف
            lastStocktakeDate: st.date,
            updatedAt: new Date(),
          })
          .where(eq(inventoryItems.id, l.itemId));
      }

      await db.update(inventoryStocktakes).set({ status: "done" }).where(eq(inventoryStocktakes.id, stocktakeId));
      emitRefresh("inventory");
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db
      .delete(inventoryStocktakes)
      .where(eq(inventoryStocktakes.id, Number(id)))
      .returning({ id: inventoryStocktakes.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "الجرد غير موجود" }, { status: 404 });
    emitRefresh("inventory");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
