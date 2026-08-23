import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { seedDatabaseIfEmpty } from "@/db/seed";
import { ensureAuthReady } from "@/lib/auth";
import { ensureSystemSettingsReady } from "@/lib/systemSettings";

export async function GET() {
  try {
    await ensureAuthReady();
    await ensureSystemSettingsReady();
    await seedDatabaseIfEmpty();
    const allSettings = await db.select().from(settings);
    return NextResponse.json({
      success: true,
      settings: allSettings[0] || null,
    });
  } catch (error: any) {
    console.error("Init Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
