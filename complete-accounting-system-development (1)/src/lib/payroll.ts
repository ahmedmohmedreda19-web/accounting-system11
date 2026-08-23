// قواعد المرتب:
// 1) الأساس = الراتب الأساسي الشهري
// 2) الإجازة الرسمية: لا زيادة ولا خصم (مدفوعة ضمن الأساسي)
// 3) الإجازة السنوية داخل رصيد 22: لا زيادة ولا خصم
// 4) بعد نفاد السنوي: الزائد يُخصم يوم بيوم (كغياب)
// 5) الغياب والإجازة الأخرى: خصم يوم بيوم
// 6) الإضافي: زيادة ساعة بساعة × المعامل
// 7) الساعات الناقصة عن اليوم الرسمي: خصم ساعة بساعة

export type PayrollInputs = {
  baseSalary: number;
  dailyHours: number;
  workDaysPerMonth: number;
  overtimeMultiplier: number;
  allowanceRate: number;
  allowanceDays: number;
  bonuses: number;
  regularHours?: number;
  overtimeHours: number;
  shortHours?: number; // ساعات ناقصة عن الدوام الرسمي
  presentDays?: number;
  holidayDays?: number;
  annualLeaveDays: number;
  annualLeaveBalance: number; // الرصيد المتاح قبل استخدام أيام هذا الشهر
  otherLeaveDays: number;
  otherLeaveRatio?: number; // ثابت 1
  absenceDays: number;
  deductions: number;
  advanceDeduction: number;
  payFromAttendance?: boolean; // kept for compatibility; base always monthly salary now
};

export type PayrollComputation = {
  dailyRate: number;
  hourlyRate: number;
  allowanceTotal: number;
  regularHours: number;
  overtimeHours: number;
  shortHours: number;
  attendancePay: number; // = baseSalary (الأساسي ثابت)
  holidayPay: number; // 0 - محايد
  annualLeavePay: number; // 0 - محايد
  overtimeAmount: number;
  shortHoursDeduction: number;
  annualLeavePaidDays: number;
  annualLeaveExcessDays: number;
  annualLeaveExcessDeduction: number;
  otherLeaveDeduction: number;
  absenceDeduction: number;
  leaveDeduction: number;
  totalAdditions: number;
  totalDeductions: number;
  netSalary: number;
  remainingAnnualBalance: number;
};

const safe = (value: number) => (Number.isFinite(value) ? value : 0);
const positive = (value: number) => (safe(value) > 0 ? safe(value) : 0);

export function computePayroll(input: PayrollInputs): PayrollComputation {
  const baseSalary = positive(input.baseSalary);
  const dailyHours = positive(input.dailyHours) || 9;
  const workDays = positive(input.workDaysPerMonth) || 30;
  const overtimeMultiplier = positive(input.overtimeMultiplier) || 1.5;

  const dailyRate = baseSalary / workDays;
  const hourlyRate = dailyRate / dailyHours;
  const allowanceTotal = positive(input.allowanceRate) * positive(input.allowanceDays);

  const regularHours = positive(input.regularHours || 0);
  const overtimeHours = positive(input.overtimeHours);
  const presentDays = positive(input.presentDays || 0);

  // ساعات ناقصة: إما مرسلة مباشرة، أو تُقدَّر من أيام الحضور × الساعات الرسمية − الساعات العادية
  let shortHours = positive(input.shortHours || 0);
  if (shortHours <= 0 && presentDays > 0) {
    const expected = presentDays * dailyHours;
    shortHours = Math.max(0, Math.round((expected - regularHours) * 100) / 100);
  }

  // السنوي: داخل الرصيد مدفوع (محايد)، الزائد = غياب
  const annualUsed = positive(input.annualLeaveDays);
  const balance = Math.max(0, Math.round(positive(input.annualLeaveBalance)));
  const annualLeavePaidDays = Math.min(annualUsed, balance);
  const annualLeaveExcessDays = Math.max(0, annualUsed - balance);
  const remainingAnnualBalance = Math.max(0, balance - annualLeavePaidDays);

  // خصومات الأيام (يوم بيوم)
  const otherLeaveDays = positive(input.otherLeaveDays);
  const absenceDays = positive(input.absenceDays) + annualLeaveExcessDays;
  const otherLeaveDeduction = otherLeaveDays * dailyRate;
  const absenceDeduction = absenceDays * dailyRate;
  const annualLeaveExcessDeduction = annualLeaveExcessDays * dailyRate;
  const leaveDeduction = otherLeaveDeduction + absenceDeduction; // includes excess annual

  // الإضافي والساعات الناقصة (ساعة بساعة)
  const overtimeAmount = overtimeHours * hourlyRate * overtimeMultiplier;
  const shortHoursDeduction = shortHours * hourlyRate;

  // الإجازات المدفوعة (رسمية + سنوي داخل الرصيد) = 0 تأثير على المبلغ
  const holidayPay = 0;
  const annualLeavePay = 0;

  // الأساس دائمًا الراتب الأساسي (مش بنزوّد فلوس للإجازات المدفوعة)
  const attendancePay = baseSalary;

  const totalAdditions = baseSalary + allowanceTotal + positive(input.bonuses) + overtimeAmount;
  const totalDeductions =
    positive(input.deductions) +
    positive(input.advanceDeduction) +
    leaveDeduction +
    shortHoursDeduction;

  const netSalary = totalAdditions - totalDeductions;

  return {
    dailyRate,
    hourlyRate,
    allowanceTotal,
    regularHours,
    overtimeHours,
    shortHours,
    attendancePay,
    holidayPay,
    annualLeavePay,
    overtimeAmount,
    shortHoursDeduction,
    annualLeavePaidDays,
    annualLeaveExcessDays,
    annualLeaveExcessDeduction,
    otherLeaveDeduction,
    absenceDeduction,
    leaveDeduction,
    totalAdditions,
    totalDeductions,
    netSalary,
    remainingAnnualBalance,
  };
}
