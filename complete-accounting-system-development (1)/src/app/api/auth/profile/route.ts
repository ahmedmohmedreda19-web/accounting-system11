import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

export async function PUT(req: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ success: false, error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newUsername = String(body.username || "").trim().toLowerCase();
    const newFullName = String(body.fullName || "").trim();
    const newPassword = String(body.newPassword || "");

    const userList = await db.select().from(users).where(eq(users.id, currentUser.id)).limit(1);
    const user = userList[0];
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return NextResponse.json({ success: false, error: "كلمة المرور الحالية غير صحيحة" }, { status: 400 });
    }

    if (newUsername.length < 3 || !newFullName) {
      return NextResponse.json({ success: false, error: "اسم المستخدم والاسم الظاهر مطلوبان" }, { status: 400 });
    }

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json({ success: false, error: "كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف" }, { status: 400 });
    }

    const duplicate = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, newUsername))
      .limit(1);
    if (duplicate[0] && duplicate[0].id !== currentUser.id) {
      return NextResponse.json({ success: false, error: "اسم المستخدم مستخدم بالفعل" }, { status: 409 });
    }

    await db
      .update(users)
      .set({
        username: newUsername,
        fullName: newFullName,
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, currentUser.id));

    return NextResponse.json({
      success: true,
      user: { ...currentUser, username: newUsername, fullName: newFullName },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
