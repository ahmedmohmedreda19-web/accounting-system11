import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, ensureAuthReady, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    await ensureAuthReady();
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "اكتب اسم المستخدم وكلمة المرور" },
        { status: 400 }
      );
    }

    const result = await db
      .select()
      .from(users)
      .where(and(eq(users.username, username), eq(users.isActive, true)))
      .limit(1);

    const user = result[0];
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { success: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    await createSession(user.id);
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        title: user.title || "",
        permissions: Array.isArray(user.permissions) ? user.permissions : [],
      },
    });
  } catch (error: any) {
    console.error("Login/database bootstrap error:", error);
    const causeMessage = error?.cause?.message || error?.message || "Unknown database error";
    return NextResponse.json(
      {
        success: false,
        error:
          "تعذر الاتصال بقاعدة البيانات أو تجهيز جدول المستخدمين. تأكد من DATABASE_URL في Vercel ثم أعد النشر.",
        details: process.env.NODE_ENV === "development" ? causeMessage : undefined,
      },
      { status: 500 }
    );
  }
}
