import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { forbidden, unauthorized } from "@/app/api/_lib/guard";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (currentUser.role !== "admin") return forbidden();

  try {
    const list = await db
      .select({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        role: users.role,
        title: users.title,
        permissions: users.permissions,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.id));
    return NextResponse.json({ success: true, users: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return unauthorized();
  if (currentUser.role !== "admin") return forbidden();

  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const fullName = String(body.fullName || "").trim();
    const password = String(body.password || "");
    const role = body.role === "admin" ? "admin" : "user";
    const title = String(body.title || "").trim();
    const permissions = Array.isArray(body.permissions)
      ? body.permissions.filter((p: any) => typeof p === "string")
      : ["dashboard"];

    if (username.length < 3 || !fullName || password.length < 6) {
      return NextResponse.json(
        { success: false, error: "اسم المستخدم والاسم وكلمة المرور (6 أحرف على الأقل) مطلوبة" },
        { status: 400 }
      );
    }

    const duplicate = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
    if (duplicate[0]) {
      return NextResponse.json({ success: false, error: "اسم المستخدم مستخدم بالفعل" }, { status: 409 });
    }

    const [created] = await db
      .insert(users)
      .values({
        username,
        fullName,
        role,
        title,
        permissions: role === "admin" ? [] : permissions,
        passwordHash: await hashPassword(password),
        isActive: true,
      })
      .returning({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        role: users.role,
        title: users.title,
        permissions: users.permissions,
        isActive: users.isActive,
      });

    return NextResponse.json({ success: true, user: created });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
