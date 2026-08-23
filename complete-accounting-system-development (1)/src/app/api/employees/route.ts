import { NextResponse } from "next/server";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";

export async function GET() {
  try {
    const list = await db.select().from(employees).orderBy(desc(employees.id));
    return NextResponse.json({ success: true, employees: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const countArr = await db.select().from(employees);
    const code = body.code || `EMP-${String(countArr.length + 1).padStart(3, "0")}`;

    const allowanceRate = parseFloat(body.allowanceRate || "0") || 0;
    const allowanceDays = parseInt(body.allowanceDays || "0", 10) || 0;
    const allowancesTotal = allowanceRate * allowanceDays;

    const inserted = await db
      .insert(employees)
      .values({
        code,
        name: body.name,
        jobTitle: body.jobTitle,
        department: body.department || "عام",
        phone: body.phone || null,
        nationalId: body.nationalId || null,
        baseSalary: body.baseSalary ? String(body.baseSalary) : "0.00",
        allowanceRate: allowanceRate.toFixed(2),
        allowanceDays,
        allowances: allowancesTotal.toFixed(2),
        dailyHours: (parseFloat(body.dailyHours || "9") || 9).toFixed(2),
        workDaysPerMonth: parseInt(body.workDaysPerMonth || "30", 10) || 30,
        overtimeMultiplier: (parseFloat(body.overtimeMultiplier || "1.5") || 1.5).toFixed(2),
        annualLeaveEntitlement: parseInt(body.annualLeaveEntitlement || "22", 10) || 22,
        annualLeaveBalance:
          body.annualLeaveBalance !== undefined && body.annualLeaveBalance !== ""
            ? parseInt(body.annualLeaveBalance, 10) || 0
            : parseInt(body.annualLeaveEntitlement || "22", 10) || 22,
        joiningDate: body.joiningDate || null,
        status: body.status || "active",
        notes: body.notes || null,
      })
      .returning();

    emitRefresh("employees");
    return NextResponse.json({ success: true, employee: inserted[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, jobTitle, department, phone, nationalId, baseSalary, status, notes } = body;

    const allowanceRate = parseFloat(body.allowanceRate || "0") || 0;
    const allowanceDays = parseInt(body.allowanceDays || "0", 10) || 0;
    const allowancesTotal = allowanceRate * allowanceDays;

    const updated = await db
      .update(employees)
      .set({
        name,
        jobTitle,
        department,
        phone,
        nationalId,
        baseSalary: baseSalary ? String(baseSalary) : "0.00",
        allowanceRate: allowanceRate.toFixed(2),
        allowanceDays,
        allowances: allowancesTotal.toFixed(2),
        dailyHours: (parseFloat(body.dailyHours || "9") || 9).toFixed(2),
        workDaysPerMonth: parseInt(body.workDaysPerMonth || "30", 10) || 30,
        overtimeMultiplier: (parseFloat(body.overtimeMultiplier || "1.5") || 1.5).toFixed(2),
        annualLeaveEntitlement: parseInt(body.annualLeaveEntitlement || "22", 10) || 22,
        annualLeaveBalance:
          body.annualLeaveBalance !== undefined && body.annualLeaveBalance !== ""
            ? parseInt(body.annualLeaveBalance, 10) || 0
            : undefined,
        status,
        notes,
      })
      .where(eq(employees.id, Number(id)))
      .returning();

    emitRefresh("employees");
    return NextResponse.json({ success: true, employee: updated[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const deleted = await db.delete(employees).where(eq(employees.id, Number(id))).returning({ id: employees.id });
    if (!deleted[0]) return NextResponse.json({ success: false, error: "الموظف غير موجود" }, { status: 404 });
    emitRefresh("employees");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
