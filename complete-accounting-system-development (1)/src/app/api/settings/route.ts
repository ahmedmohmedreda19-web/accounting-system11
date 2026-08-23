import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ensureSystemSettingsReady } from "@/lib/systemSettings";
import { emitRefresh } from "@/lib/events";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  try {
    await ensureSystemSettingsReady();
    const list = await db
      .select()
      .from(settings)
      .orderBy(desc(settings.updatedAt), desc(settings.id))
      .limit(1);
    return NextResponse.json(
      { success: true, settings: list[0] || null },
      { headers: noStoreHeaders }
    );
  } catch (error: any) {
    console.error("Settings GET error:", error);
    return NextResponse.json(
      { success: false, error: "تعذر تحميل إعدادات النظام", details: error.message },
      { status: 500, headers: noStoreHeaders }
    );
  }
}

export async function PUT(req: Request) {
  try {
    await ensureSystemSettingsReady();
    const body = await req.json();
    const list = await db
      .select()
      .from(settings)
      .orderBy(desc(settings.updatedAt), desc(settings.id))
      .limit(1);

    // appName is required; tagline may be any text, including an empty string.
    const appName = String(body.appName ?? "").trim();
    const appTagline = String(body.appTagline ?? "").trim();
    if (!appName) {
      return NextResponse.json(
        { success: false, error: "اكتب اسم البرنامج أولاً" },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const values = {
      companyName: String(body.companyName ?? "").trim(),
      companyAddress: String(body.companyAddress ?? ""),
      companyPhone: String(body.companyPhone ?? ""),
      companyEmail: String(body.companyEmail ?? ""),
      taxNumber: String(body.taxNumber ?? ""),
      commercialRegister: String(body.commercialRegister ?? ""),
      currencySymbol: String(body.currencySymbol ?? "ج.م"),
      appName,
      appTagline,
      defaultVatRate: String(body.defaultVatRate ?? "14.00"),
      defaultDailyHours: String(body.defaultDailyHours ?? "9.00"),
      defaultWorkDaysPerMonth:
        parseInt(String(body.defaultWorkDaysPerMonth ?? "30"), 10) || 30,
      defaultOvertimeMultiplier: String(body.defaultOvertimeMultiplier ?? "1.50"),
      updatedAt: new Date(),
    };

    let saved;
    if (list.length > 0) {
      [saved] = await db
        .update(settings)
        .set(values)
        .where(eq(settings.id, list[0].id))
        .returning();
    } else {
      [saved] = await db.insert(settings).values(values).returning();
    }

    emitRefresh("settings");
    return NextResponse.json(
      {
        success: true,
        settings: saved,
        message: `تم تغيير اسم البرنامج إلى «${saved.appName}»`,
      },
      { headers: noStoreHeaders }
    );
  } catch (error: any) {
    console.error("Settings PUT error:", error);
    return NextResponse.json(
      { success: false, error: "تعذر حفظ الإعدادات", details: error.message },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
