import { NextResponse } from "next/server";
import { requireUser, type SafeUser } from "@/lib/auth";

export async function getApiUser(): Promise<SafeUser | null> {
  return requireUser();
}

export function unauthorized() {
  return NextResponse.json(
    { success: false, error: "يجب تسجيل الدخول أولاً" },
    { status: 401 }
  );
}

export function forbidden() {
  return NextResponse.json(
    { success: false, error: "ليس لديك صلاحية لتنفيذ هذه العملية" },
    { status: 403 }
  );
}
