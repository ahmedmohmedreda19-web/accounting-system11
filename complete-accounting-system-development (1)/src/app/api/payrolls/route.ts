import { NextResponse } from "next/server";
import { db } from "@/db";
import { payrolls, employees, treasuries, treasuryTransactions, employeeAdvances, advanceInstallments, attendanceRecords } from "@/db/schema";
import { and, asc, eq, desc, inArray } from "drizzle-orm";
import { emitRefresh } from "@/lib/events";
import { computePayroll } from "@/lib/payroll";

const positive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

export async function GET() {
  try {
    const list = await db
      .select({
        id: payrolls.id,
        payrollNumber: payrolls.payrollNumber,
        employeeId: payrolls.employeeId,
        employeeName: employees.name,
        employeeJob: employees.jobTitle,
        employeeCode: employees.code,
        treasuryId: payrolls.treasuryId,
        treasuryName: treasuries.name,
        monthPeriod: payrolls.monthPeriod,
        baseSalary: payrolls.baseSalary,
        allowanceRate: payrolls.allowanceRate,
        allowanceDays: payrolls.allowanceDays,
        allowances: payrolls.allowances,
        dailyRate: payrolls.dailyRate,
        hourlyRate: payrolls.hourlyRate,
        regularHours: payrolls.regularHours,
        workedHours: payrolls.workedHours,
        shortHours: payrolls.shortHours,
        shortHoursDeduction: payrolls.shortHoursDeduction,
        attendancePay: payrolls.attendancePay,
        overtimeHours: payrolls.overtimeHours,
        overtimeAmount: payrolls.overtimeAmount,
        annualLeaveDays: payrolls.annualLeaveDays,
        otherLeaveDays: payrolls.otherLeaveDays,
        otherLeaveRatio: payrolls.otherLeaveRatio,
        leaveDeduction: payrolls.leaveDeduction,
        bonuses: payrolls.bonuses,
        deductions: payrolls.deductions,
        advanceDeduction: payrolls.advanceDeduction,
        netSalary: payrolls.netSalary,
        status: payrolls.status,
        paidDate: payrolls.paidDate,
        notes: payrolls.notes,
        createdAt: payrolls.createdAt,
      })
      .from(payrolls)
      .innerJoin(employees, eq(payrolls.employeeId, employees.id))
      .leftJoin(treasuries, eq(payrolls.treasuryId, treasuries.id))
      .orderBy(desc(payrolls.id));

    return NextResponse.json({ success: true, payrolls: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    const payrollList = await db.select().from(payrolls).where(eq(payrolls.id, Number(id))).limit(1);
    const payroll = payrollList[0];
    if (!payroll) return NextResponse.json({ success: false, error: "مسير الراتب غير موجود" }, { status: 404 });

    if (payroll.status === "paid" && payroll.treasuryId) {
      const treasuryList = await db.select().from(treasuries).where(eq(treasuries.id, payroll.treasuryId)).limit(1);
      if (treasuryList[0]) {
        const restoredBalance = parseFloat(treasuryList[0].balance || "0") + parseFloat(payroll.netSalary || "0");
        await db.update(treasuries).set({ balance: restoredBalance.toFixed(2) }).where(eq(treasuries.id, payroll.treasuryId));
      }
      await db.delete(treasuryTransactions).where(
        and(eq(treasuryTransactions.referenceType, "payroll"), eq(treasuryTransactions.referenceId, payroll.id))
      );
    }
    await db.delete(payrolls).where(eq(payrolls.id, payroll.id));
    emitRefresh("payrolls");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // Action 1: Create payroll slip
    if (action === "create") {
      const { employeeId, monthPeriod, baseSalary, bonuses, deductions, advanceDeduction, notes } = body;

      const empArr = await db.select().from(employees).where(eq(employees.id, Number(employeeId))).limit(1);
      const emp = empArr[0];
      if (!emp) return NextResponse.json({ success: false, error: "الموظف غير موجود" }, { status: 404 });

      // Load the attendance record for the same month if it exists
      const attArr = await db
        .select()
        .from(attendanceRecords)
        .where(and(eq(attendanceRecords.employeeId, emp.id), eq(attendanceRecords.monthPeriod, monthPeriod)))
        .limit(1);
      const att = attArr[0];

      const overtimeHours = body.overtimeHours !== undefined ? parseFloat(body.overtimeHours || "0") : parseFloat(att?.overtimeHours || "0");
      const regularHours = body.regularHours !== undefined ? parseFloat(body.regularHours || "0") : parseFloat(att?.regularHours || "0");
      const workedHours = body.workedHours !== undefined ? parseFloat(body.workedHours || "0") : parseFloat(att?.workedHours || "0");
      const shortHours = body.shortHours !== undefined ? parseFloat(body.shortHours || "0") : parseFloat(att?.shortHours || "0");
      const presentDays = body.presentDays !== undefined ? parseInt(body.presentDays || "0", 10) : att?.presentDays || 0;
      const holidayDays = body.holidayDays !== undefined ? parseInt(body.holidayDays || "0", 10) : att?.holidayDays || 0;
      const annualLeaveDays = body.annualLeaveDays !== undefined ? parseInt(body.annualLeaveDays || "0", 10) : att?.annualLeaveDays || 0;
      const otherLeaveDays = body.otherLeaveDays !== undefined ? parseFloat(body.otherLeaveDays || "0") : parseFloat(att?.otherLeaveDays || "0");
      const otherLeaveRatio = 1; // يوم بيوم دائماً
      const absenceDays = body.absenceDays !== undefined ? parseFloat(body.absenceDays || "0") : parseFloat(att?.absenceDays || "0");

      const base = parseFloat(baseSalary || emp.baseSalary || "0");
      const allowanceRate = parseFloat(body.allowanceRate ?? emp.allowanceRate ?? "0") || 0;
      const allowanceDays = parseInt(body.allowanceDays ?? String(emp.allowanceDays ?? 0), 10) || 0;
      const bon = parseFloat(bonuses || "0");
      const ded = parseFloat(deductions || "0");
      const advDed = parseFloat(advanceDeduction || "0");

      // رصيد السنوي قبل استخدام أيام هذا الشهر
      const currentBalance = emp.annualLeaveBalance ?? 22;
      const balanceBefore = currentBalance + annualLeaveDays;

      const calc = computePayroll({
        baseSalary: base,
        dailyHours: parseFloat(emp.dailyHours || "9"),
        workDaysPerMonth: emp.workDaysPerMonth ?? 30,
        overtimeMultiplier: parseFloat(emp.overtimeMultiplier || "1.5"),
        allowanceRate,
        allowanceDays,
        bonuses: bon,
        regularHours,
        overtimeHours,
        shortHours,
        presentDays,
        holidayDays,
        annualLeaveDays,
        annualLeaveBalance: balanceBefore,
        otherLeaveDays,
        otherLeaveRatio,
        absenceDays,
        deductions: ded,
        advanceDeduction: advDed,
        payFromAttendance: true,
      });

      const net = calc.netSalary;

      const pCount = await db.select().from(payrolls);
      const payrollNumber = `PAY-${monthPeriod}-${String(pCount.length + 1).padStart(3, "0")}`;

      const [inserted] = await db
        .insert(payrolls)
        .values({
          payrollNumber,
          employeeId: Number(employeeId),
          monthPeriod,
          baseSalary: base.toFixed(2),
          allowanceRate: allowanceRate.toFixed(2),
          allowanceDays,
          allowances: calc.allowanceTotal.toFixed(2),
          dailyRate: calc.dailyRate.toFixed(2),
          hourlyRate: calc.hourlyRate.toFixed(2),
          regularHours: calc.regularHours.toFixed(2),
          workedHours: (workedHours || calc.regularHours + calc.overtimeHours).toFixed(2),
          shortHours: calc.shortHours.toFixed(2),
          shortHoursDeduction: calc.shortHoursDeduction.toFixed(2),
          attendancePay: calc.attendancePay.toFixed(2),
          overtimeHours: calc.overtimeHours.toFixed(2),
          overtimeAmount: calc.overtimeAmount.toFixed(2),
          annualLeaveDays,
          otherLeaveDays: positive(otherLeaveDays).toFixed(2),
          otherLeaveRatio: "1.00",
          leaveDeduction: calc.leaveDeduction.toFixed(2),
          bonuses: bon.toFixed(2),
          deductions: ded.toFixed(2),
          advanceDeduction: advDed.toFixed(2),
          netSalary: net.toFixed(2),
          status: "draft",
          notes: notes || null,
        })
        .returning();

      emitRefresh("payrolls");
      return NextResponse.json({ success: true, payroll: inserted });
    }

    // Action 2: Pay payroll slip
    if (action === "pay") {
      const { payrollId, treasuryId, paidDate } = body;

      const pArr = await db.select().from(payrolls).where(eq(payrolls.id, Number(payrollId)));
      if (!pArr.length) {
        return NextResponse.json({ success: false, error: "مسير الراتب غير موجود" }, { status: 404 });
      }

      const payRecord = pArr[0];
      if (payRecord.status === "paid") {
        return NextResponse.json({ success: false, error: "تم صرف هذا الراتب مسبقاً" }, { status: 400 });
      }

      const trArr = await db.select().from(treasuries).where(eq(treasuries.id, Number(treasuryId)));
      if (!trArr.length) {
        return NextResponse.json({ success: false, error: "الخزينة المحددة غير موجودة" }, { status: 404 });
      }

      const tr = trArr[0];
      const net = parseFloat(payRecord.netSalary);
      const trBal = parseFloat(tr.balance || "0");

      if (trBal < net) {
        return NextResponse.json(
          { success: false, error: `الرصيد المتاح بالخزينة (${trBal.toFixed(2)}) لا يكفي لصرف صافي الراتب (${net.toFixed(2)})` },
          { status: 400 }
        );
      }

      const empArr = await db.select().from(employees).where(eq(employees.id, payRecord.employeeId));
      const empName = empArr[0]?.name || "";

      // Deduct from treasury
      const newTrBal = trBal - net;
      await db.update(treasuries).set({ balance: newTrBal.toFixed(2) }).where(eq(treasuries.id, tr.id));

      // Update payroll status
      await db
        .update(payrolls)
        .set({
          status: "paid",
          paidDate: paidDate || new Date().toISOString().split("T")[0],
          treasuryId: tr.id,
        })
        .where(eq(payrolls.id, payRecord.id));

      // Log transaction
      const txCount = await db.select().from(treasuryTransactions);
      await db.insert(treasuryTransactions).values({
        txNumber: `TX-${new Date().getFullYear()}-${String(txCount.length + 1).padStart(4, "0")}`,
        treasuryId: tr.id,
        type: "withdrawal",
        amount: net.toFixed(2),
        date: paidDate || new Date().toISOString().split("T")[0],
        category: "payroll",
        referenceType: "payroll",
        referenceId: payRecord.id,
        description: `صرف راتب شهر ${payRecord.monthPeriod} للموظف (${empName})`,
        balanceAfter: newTrBal.toFixed(2),
      });

      // Apply advance installment payments from payroll deduction
      let remainingDed = parseFloat(payRecord.advanceDeduction || "0");
      if (remainingDed > 0) {
        const empAdv = await db
          .select()
          .from(employeeAdvances)
          .where(and(eq(employeeAdvances.employeeId, payRecord.employeeId), eq(employeeAdvances.status, "active")))
          .orderBy(asc(employeeAdvances.id));

        for (const adv of empAdv) {
          if (remainingDed <= 0.0001) break;
          const installments = await db
            .select()
            .from(advanceInstallments)
            .where(and(eq(advanceInstallments.advanceId, adv.id), inArray(advanceInstallments.status, ["pending", "partial"])))
            .orderBy(asc(advanceInstallments.installmentNo));

          let paidOnThisAdvance = 0;
          for (const inst of installments) {
            if (remainingDed <= 0.0001) break;
            const instAmount = parseFloat(inst.amount || "0");
            const alreadyPaid = parseFloat(inst.paidAmount || "0");
            const due = Math.max(0, instAmount - alreadyPaid);
            if (due <= 0) continue;
            const payNow = Math.min(due, remainingDed);
            const newPaid = alreadyPaid + payNow;
            const instStatus = newPaid + 0.0001 >= instAmount ? "paid" : "partial";
            await db
              .update(advanceInstallments)
              .set({
                paidAmount: newPaid.toFixed(2),
                status: instStatus,
                paidDate: paidDate || new Date().toISOString().split("T")[0],
                payrollId: payRecord.id,
              })
              .where(eq(advanceInstallments.id, inst.id));
            paidOnThisAdvance += payNow;
            remainingDed -= payNow;
          }

          if (paidOnThisAdvance > 0) {
            const newRepaid = parseFloat(adv.repaidAmount || "0") + paidOnThisAdvance;
            const advStatus = newRepaid + 0.0001 >= parseFloat(adv.amount || "0") ? "fully_paid" : "active";
            await db
              .update(employeeAdvances)
              .set({ repaidAmount: newRepaid.toFixed(2), status: advStatus })
              .where(eq(employeeAdvances.id, adv.id));
          }
        }
      }

      emitRefresh("payrolls");
      return NextResponse.json({ success: true, message: "تم صرف الراتب بنجاح" });
    }

    return NextResponse.json({ success: false, error: "الإجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
