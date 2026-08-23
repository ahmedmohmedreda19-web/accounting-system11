import { NextResponse } from "next/server";
import { db } from "@/db";
import { expenseCategories } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const list = await db.select().from(expenseCategories).orderBy(desc(expenseCategories.id));
    return NextResponse.json({ success: true, categories: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const inserted = await db
      .insert(expenseCategories)
      .values({
        name: body.name,
        type: body.type || "operating",
        monthlyBudget: body.monthlyBudget ? String(body.monthlyBudget) : "0.00",
        description: body.description || null,
      })
      .returning();

    return NextResponse.json({ success: true, category: inserted[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, type, monthlyBudget, description } = body;

    const updated = await db
      .update(expenseCategories)
      .set({
        name,
        type,
        monthlyBudget: monthlyBudget ? String(monthlyBudget) : "0.00",
        description,
      })
      .where(eq(expenseCategories.id, Number(id)))
      .returning();

    return NextResponse.json({ success: true, category: updated[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db
      .delete(expenseCategories)
      .where(eq(expenseCategories.id, Number(id)))
      .returning({ id: expenseCategories.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "التصنيف غير موجود" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
