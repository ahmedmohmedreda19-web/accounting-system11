import { NextResponse } from "next/server";
import { db } from "@/db";
import { attendanceDays, attendanceRecords, employees } from "@/db/schema";
import { and, asc, desc, eq } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";
import { calcDayHours, monthPeriodFromDate } from "@/lib/attendance";

async function rebuildMonthlySummary(employeeId: number, monthPeriod: string) {
  const empRows = await db.select().from(employees).where(eq(employees.id, employeeId)).limit(1);
  const emp = empRows[0];
  if (!emp) return;

  const days = await db
    .select()
    .from(attendanceDays)
    .where(and(eq(attendanceDays.employeeId, employeeId)));

  const monthDays = days.filter((d) => monthPeriodFromDate(d.workDate) === monthPeriod);

  let workedHours = 0;
  let regularHours = 0;
  let overtimeHours = 0;
  let shortHours = 0;
  let presentDays = 0;
  let absenceDays = 0;
  let annualLeaveDays = 0;
  let otherLeaveDays = 0;
  let holidayDays = 0;

  const dailyHours = parseFloat(emp.dailyHours || "9") || 9;

  for (const d of monthDays) {
    workedHours += parseFloat(d.workedHours || "0");
    regularHours += parseFloat(d.regularHours || "0");
    overtimeHours += parseFloat(d.overtimeHours || "0");
    if (d.status === "present") {
      presentDays += 1;
      // لو حضر أقل من الساعات الرسمية: الفرق ساعات ناقصة
      const dayWorked = parseFloat(d.workedHours || "0");
      if (dayWorked > 0 && dayWorked < dailyHours) {
        shortHours += dailyHours - dayWorked;
      }
    }
    if (d.status === "absent") absenceDays += 1;
    if (d.status === "annual_leave") annualLeaveDays += 1;
    if (d.status === "other_leave") otherLeaveDays += 1;
    if (d.status === "holiday") holidayDays += 1;
  }

  shortHours = Math.round(shortHours * 100) / 100;

  // الإجازة السنوية تُحفظ بعدد أيامها الفعلي؛ الخصم يُحسب لاحقاً في المرتب:
  // داخل الرصيد = لا زيادة ولا خصم، الزائد = غياب يوم بيوم
  const existing = await db
    .select()
    .from(attendanceRecords)
    .where(and(eq(attendanceRecords.employeeId, employeeId), eq(attendanceRecords.monthPeriod, monthPeriod)))
    .limit(1);

  const payload = {
    overtimeHours: overtimeHours.toFixed(2),
    regularHours: regularHours.toFixed(2),
    workedHours: workedHours.toFixed(2),
    shortHours: shortHours.toFixed(2),
    presentDays,
    holidayDays,
    annualLeaveDays,
    otherLeaveDays: otherLeaveDays.toFixed(2),
    otherLeaveRatio: "1.00", // يوم بيوم دائماً
    absenceDays: absenceDays.toFixed(2),
  };

  if (existing[0]) {
    // preserve manually entered ratio/notes if any
    await db
      .update(attendanceRecords)
      .set({
        ...payload,
        otherLeaveRatio: existing[0].otherLeaveRatio || "1.00",
      })
      .where(eq(attendanceRecords.id, existing[0].id));
  } else {
    const countAll = await db.select().from(attendanceRecords);
    const recordNumber = `ATT-${monthPeriod}-${String(countAll.length + 1).padStart(3, "0")}`;
    await db.insert(attendanceRecords).values({
      recordNumber,
      employeeId,
      monthPeriod,
      ...payload,
      notes: "ملخص محسوب من الحضور اليومي",
    });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month") || "";
    const employeeId = searchParams.get("employeeId");

    const dayRows = await db
      .select({
        id: attendanceDays.id,
        employeeId: attendanceDays.employeeId,
        employeeName: employees.name,
        employeeCode: employees.code,
        employeeJob: employees.jobTitle,
        dailyHours: employees.dailyHours,
        workDate: attendanceDays.workDate,
        checkIn: attendanceDays.checkIn,
        checkOut: attendanceDays.checkOut,
        workedHours: attendanceDays.workedHours,
        regularHours: attendanceDays.regularHours,
        overtimeHours: attendanceDays.overtimeHours,
        status: attendanceDays.status,
        notes: attendanceDays.notes,
        createdAt: attendanceDays.createdAt,
      })
      .from(attendanceDays)
      .innerJoin(employees, eq(attendanceDays.employeeId, employees.id))
      .orderBy(desc(attendanceDays.workDate), asc(employees.name));

    const days = dayRows.filter((d) => {
      if (month && monthPeriodFromDate(d.workDate) !== month) return false;
      if (employeeId && String(d.employeeId) !== String(employeeId)) return false;
      return true;
    });

    // monthly summaries (legacy + computed)
    const summaries = await db
      .select({
        id: attendanceRecords.id,
        recordNumber: attendanceRecords.recordNumber,
        employeeId: attendanceRecords.employeeId,
        employeeName: employees.name,
        employeeCode: employees.code,
        employeeJob: employees.jobTitle,
        monthPeriod: attendanceRecords.monthPeriod,
        overtimeHours: attendanceRecords.overtimeHours,
        regularHours: attendanceRecords.regularHours,
        workedHours: attendanceRecords.workedHours,
        shortHours: attendanceRecords.shortHours,
        presentDays: attendanceRecords.presentDays,
        holidayDays: attendanceRecords.holidayDays,
        annualLeaveDays: attendanceRecords.annualLeaveDays,
        otherLeaveDays: attendanceRecords.otherLeaveDays,
        otherLeaveRatio: attendanceRecords.otherLeaveRatio,
        absenceDays: attendanceRecords.absenceDays,
        notes: attendanceRecords.notes,
        annualLeaveBalance: employees.annualLeaveBalance,
        annualLeaveEntitlement: employees.annualLeaveEntitlement,
        baseSalary: employees.baseSalary,
        dailyHours: employees.dailyHours,
        workDaysPerMonth: employees.workDaysPerMonth,
        overtimeMultiplier: employees.overtimeMultiplier,
      })
      .from(attendanceRecords)
      .innerJoin(employees, eq(attendanceRecords.employeeId, employees.id))
      .orderBy(desc(attendanceRecords.id));

    const filteredSummaries = month
      ? summaries.filter((s) => s.monthPeriod === month)
      : summaries;

    return NextResponse.json({
      success: true,
      days,
      records: filteredSummaries,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function upsertOneDay(input: {
  employeeId: number;
  workDate: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status?: string;
  notes?: string | null;
}) {
  const employeeId = Number(input.employeeId);
  const workDate = String(input.workDate || "").slice(0, 10);
  const checkIn = input.checkIn ? String(input.checkIn).slice(0, 5) : null;
  const checkOut = input.checkOut ? String(input.checkOut).slice(0, 5) : null;
  const status = String(input.status || "present");
  const notes = input.notes || null;

  if (!employeeId || !workDate) {
    throw new Error("الموظف وتاريخ اليوم مطلوبان");
  }

  const empRows = await db.select().from(employees).where(eq(employees.id, employeeId)).limit(1);
  const emp = empRows[0];
  if (!emp) throw new Error("الموظف غير موجود");

  const dailyHours = parseFloat(emp.dailyHours || "9") || 9;
  const entitlement = emp.annualLeaveEntitlement ?? 22;
  let balanceAfter = emp.annualLeaveBalance ?? 22;
  let finalStatus = status;
  let finalNotes = notes;
  let convertedToAbsence = false;

  const existing = await db
    .select()
    .from(attendanceDays)
    .where(and(eq(attendanceDays.employeeId, employeeId), eq(attendanceDays.workDate, workDate)))
    .limit(1);

  const wasAnnual = existing[0]?.status === "annual_leave";
  if (status === "annual_leave" && !wasAnnual) {
    if (balanceAfter <= 0) {
      finalStatus = "absent";
      convertedToAbsence = true;
      finalNotes = `${notes ? notes + " | " : ""}تم التحويل لغياب لأن رصيد الإجازة السنوية خلص`;
    } else {
      balanceAfter = Math.max(0, balanceAfter - 1);
      await db
        .update(employees)
        .set({ annualLeaveBalance: balanceAfter })
        .where(eq(employees.id, employeeId));
    }
  } else if (wasAnnual && status !== "annual_leave") {
    balanceAfter = Math.min(entitlement, balanceAfter + 1);
    await db
      .update(employees)
      .set({ annualLeaveBalance: balanceAfter })
      .where(eq(employees.id, employeeId));
  }

  let worked = { workedHours: 0, regularHours: 0, overtimeHours: 0 };
  if (finalStatus === "present") {
    if (!checkIn || !checkOut) {
      throw new Error(`أدخل حضور وانصراف للموظف #${employeeId}`);
    }
    worked = calcDayHours(checkIn, checkOut, dailyHours);
  }

  let row;
  if (existing[0]) {
    [row] = await db
      .update(attendanceDays)
      .set({
        checkIn: finalStatus === "present" ? checkIn : null,
        checkOut: finalStatus === "present" ? checkOut : null,
        workedHours: worked.workedHours.toFixed(2),
        regularHours: worked.regularHours.toFixed(2),
        overtimeHours: worked.overtimeHours.toFixed(2),
        status: finalStatus,
        notes: finalNotes,
      })
      .where(eq(attendanceDays.id, existing[0].id))
      .returning();
  } else {
    [row] = await db
      .insert(attendanceDays)
      .values({
        employeeId,
        workDate,
        checkIn: finalStatus === "present" ? checkIn : null,
        checkOut: finalStatus === "present" ? checkOut : null,
        workedHours: worked.workedHours.toFixed(2),
        regularHours: worked.regularHours.toFixed(2),
        overtimeHours: worked.overtimeHours.toFixed(2),
        status: finalStatus,
        notes: finalNotes,
      })
      .returning();
  }

  await rebuildMonthlySummary(employeeId, monthPeriodFromDate(workDate));
  return {
    day: row,
    annualLeaveBalance: balanceAfter,
    annualLeaveEntitlement: entitlement,
    convertedToAbsence,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "upsert_day";

    if (action === "bulk_day") {
      const workDate = String(body.workDate || "").slice(0, 10);
      const rows = Array.isArray(body.rows) ? body.rows : [];
      if (!workDate || rows.length === 0) {
        return NextResponse.json({ success: false, error: "حدد التاريخ وسجلات الموظفين" }, { status: 400 });
      }

      const results = [];
      for (const r of rows) {
        // skip empty untouched rows
        if (!r.employeeId) continue;
        if (r.status === "present" && (!r.checkIn || !r.checkOut)) continue;
        if (!r.status) continue;
        const saved = await upsertOneDay({
          employeeId: Number(r.employeeId),
          workDate,
          checkIn: r.checkIn,
          checkOut: r.checkOut,
          status: r.status,
          notes: r.notes,
        });
        results.push(saved);
      }

      emitRefresh("attendance");
      return NextResponse.json({ success: true, count: results.length, results });
    }

    if (action === "upsert_day") {
      try {
        const saved = await upsertOneDay({
          employeeId: Number(body.employeeId),
          workDate: String(body.workDate || "").slice(0, 10),
          checkIn: body.checkIn,
          checkOut: body.checkOut,
          status: body.status || "present",
          notes: body.notes || null,
        });
        emitRefresh("attendance");
        return NextResponse.json({
          success: true,
          day: saved.day,
          annualLeaveBalance: saved.annualLeaveBalance,
          annualLeaveEntitlement: saved.annualLeaveEntitlement,
          convertedToAbsence: saved.convertedToAbsence,
          message: saved.convertedToAbsence
            ? `رصيد الإجازة السنوية خلص. تم تسجيل اليوم كغياب وخصمه من الراتب.`
            : body.status === "annual_leave"
            ? `تم تسجيل إجازة سنوية وخصم يوم من الرصيد. المتبقي: ${saved.annualLeaveBalance} من ${saved.annualLeaveEntitlement}`
            : undefined,
        });
      } catch (e: any) {
        return NextResponse.json({ success: false, error: e.message }, { status: 400 });
      }
    }

    // manual monthly leave overrides still supported
    if (action === "monthly_leave") {
      const employeeId = Number(body.employeeId);
      const monthPeriod = String(body.monthPeriod || "").slice(0, 7);
      const annualLeaveDays = parseInt(body.annualLeaveDays || "0", 10) || 0;
      const otherLeaveDays = parseFloat(body.otherLeaveDays || "0") || 0;
      const otherLeaveRatio = 1; // يوم بيوم دائماً
      const absenceDays = parseFloat(body.absenceDays || "0") || 0;

      const existing = await db
        .select()
        .from(attendanceRecords)
        .where(and(eq(attendanceRecords.employeeId, employeeId), eq(attendanceRecords.monthPeriod, monthPeriod)))
        .limit(1);

      if (existing[0]) {
        await db
          .update(attendanceRecords)
          .set({
            annualLeaveDays,
            otherLeaveDays: otherLeaveDays.toFixed(2),
            otherLeaveRatio: otherLeaveRatio.toFixed(2),
            absenceDays: absenceDays.toFixed(2),
          })
          .where(eq(attendanceRecords.id, existing[0].id));
      } else {
        const countAll = await db.select().from(attendanceRecords);
        await db.insert(attendanceRecords).values({
          recordNumber: `ATT-${monthPeriod}-${String(countAll.length + 1).padStart(3, "0")}`,
          employeeId,
          monthPeriod,
          annualLeaveDays,
          otherLeaveDays: otherLeaveDays.toFixed(2),
          otherLeaveRatio: otherLeaveRatio.toFixed(2),
          absenceDays: absenceDays.toFixed(2),
        });
      }
      emitRefresh("attendance");
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    // delete day by id
    if (body.dayId) {
      const rows = await db.select().from(attendanceDays).where(eq(attendanceDays.id, Number(body.dayId))).limit(1);
      const day = rows[0];
      if (!day) return NextResponse.json({ success: false, error: "سجل اليوم غير موجود" }, { status: 404 });

      if (day.status === "annual_leave") {
        const empRows = await db.select().from(employees).where(eq(employees.id, day.employeeId)).limit(1);
        if (empRows[0]) {
          const entitlement = empRows[0].annualLeaveEntitlement ?? 22;
          const bal = empRows[0].annualLeaveBalance ?? 22;
          await db
            .update(employees)
            .set({ annualLeaveBalance: Math.min(entitlement, bal + 1) })
            .where(eq(employees.id, day.employeeId));
        }
      }

      await db.delete(attendanceDays).where(eq(attendanceDays.id, day.id));
      await rebuildMonthlySummary(day.employeeId, monthPeriodFromDate(day.workDate));
      emitRefresh("attendance");
      return NextResponse.json({ success: true });
    }

    // delete monthly summary
    const recList = await db.select().from(attendanceRecords).where(eq(attendanceRecords.id, Number(body.id))).limit(1);
    const rec = recList[0];
    if (!rec) return NextResponse.json({ success: false, error: "السجل غير موجود" }, { status: 404 });
    await db.delete(attendanceRecords).where(eq(attendanceRecords.id, rec.id));
    emitRefresh("attendance");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
