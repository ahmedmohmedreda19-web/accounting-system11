import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { forbidden, unauthorized } from "@/app/api/_lib/guard";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (currentUser.role !== "admin") return forbidden();

  try {
    const { id } = await params;
    const userId = Number(id);
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const fullName = String(body.fullName || "").trim();
    const password = String(body.password || "");
    const role = body.role === "admin" ? "admin" : "user";
    const title = String(body.title || "").trim();
    const permissions = Array.isArray(body.permissions)
      ? body.permissions.filter((p: any) => typeof p === "string")
      : null;
    const isActive = body.isActive !== false;

    if (!username || !fullName) {
      return NextResponse.json({ success: false, error: "اسم المستخدم والاسم الظاهر مطلوبان" }, { status: 400 });
    }
    if (password && password.length < 6) {
      return NextResponse.json({ success: false, error: "كلمة المرور يجب ألا تقل عن 6 أحرف" }, { status: 400 });
    }
    if (userId === currentUser.id && !isActive) {
      return NextResponse.json({ success: false, error: "لا يمكن تعطيل المستخدم الحالي" }, { status: 400 });
    }

    const duplicate = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
    if (duplicate[0] && duplicate[0].id !== userId) {
      return NextResponse.json({ success: false, error: "اسم المستخدم مستخدم بالفعل" }, { status: 409 });
    }

    const [updated] = await db
      .update(users)
      .set({
        username,
        fullName,
        role,
        title,
        ...(permissions ? { permissions: role === "admin" ? [] : permissions } : {}),
        isActive,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        role: users.role,
        title: users.title,
        permissions: users.permissions,
        isActive: users.isActive,
      });

    if (!updated) return NextResponse.json({ success: false, error: "المستخدم غير موجود" }, { status: 404 });
    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (currentUser.role !== "admin") return forbidden();

  try {
    const { id } = await params;
    const userId = Number(id);
    if (userId === currentUser.id) {
      return NextResponse.json({ success: false, error: "لا يمكن حذف المستخدم الذي سجلت الدخول به" }, { status: 400 });
    }

    await db.delete(sessions).where(eq(sessions.userId, userId));
    const deleted = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "المستخدم غير موجود" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
