import { NextResponse } from "next/server";
import { db } from "@/db";
import { chartOfAccounts } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(chartOfAccounts).orderBy(asc(chartOfAccounts.code));
    return NextResponse.json({ success: true, accounts: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim();
    const name = String(body.name || "").trim();
    const type = String(body.type || "asset");
    const notes = body.notes ? String(body.notes) : null;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: "كود الحساب واسمه مطلوبان" }, { status: 400 });
    }

    const duplicate = await db.select().from(chartOfAccounts).where(eq(chartOfAccounts.code, code)).limit(1);
    if (duplicate[0]) {
      return NextResponse.json({ success: false, error: "كود الحساب مستخدم بالفعل" }, { status: 409 });
    }

    const [created] = await db
      .insert(chartOfAccounts)
      .values({ code, name, type, notes, isActive: true })
      .returning();

    emitRefresh("accounts");
    return NextResponse.json({ success: true, account: created });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    const code = String(body.code || "").trim();
    const name = String(body.name || "").trim();
    const type = String(body.type || "asset");
    const notes = body.notes ? String(body.notes) : null;
    const isActive = body.isActive !== false;

    if (!id || !code || !name) {
      return NextResponse.json({ success: false, error: "بيانات الحساب غير مكتملة" }, { status: 400 });
    }

    const [updated] = await db
      .update(chartOfAccounts)
      .set({ code, name, type, notes, isActive })
      .where(eq(chartOfAccounts.id, id))
      .returning();

    if (!updated) return NextResponse.json({ success: false, error: "الحساب غير موجود" }, { status: 404 });
    emitRefresh("accounts");
    return NextResponse.json({ success: true, account: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db
      .delete(chartOfAccounts)
      .where(eq(chartOfAccounts.id, Number(id)))
      .returning({ id: chartOfAccounts.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "الحساب غير موجود" }, { status: 404 });
    emitRefresh("accounts");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
