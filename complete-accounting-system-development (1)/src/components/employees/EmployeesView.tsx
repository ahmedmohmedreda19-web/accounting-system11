"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";

import React, { useEffect, useMemo, useState } from "react";
import { UserCheck, Plus, Search, DollarSign, Calendar, CheckCircle2, X, Wallet, Trash2, Clock3, Save } from "lucide-react";
import { computePayroll } from "@/lib/payroll";
import { PrintButton } from "@/components/ui/PrintButton";
import { num } from "@/lib/printTable";
import { requestPreview } from "@/lib/printPreview";
import { fmt } from "@/lib/format";

interface EmployeesViewProps {
  employees: any[];
  advances: any[];
  payrolls: any[];
  treasuries: any[];
  attendance?: any[];
  attendanceDays?: any[];
  custodies?: any[];
  initialSubTab?: "directory" | "advances" | "payrolls" | "attendance" | "custodies";
  currencySymbol?: string;
  settings?: any;
  onRefresh: () => void;
}

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  advances,
  payrolls,
  treasuries,
  attendance = [],
  attendanceDays = [],
  custodies = [],
  initialSubTab = "directory",
  currencySymbol = "ج.م",
  settings = null,
  onRefresh,
}) => {
  const defaultDailyHoursSetting = parseFloat(settings?.defaultDailyHours || "9") || 9;
  const defaultWorkDaysSetting = parseInt(String(settings?.defaultWorkDaysPerMonth ?? 30), 10) || 30;
  const defaultOtSetting = parseFloat(settings?.defaultOvertimeMultiplier || "1.5") || 1.5;
  const [activeSubTab, setActiveTab] = useState<"directory" | "advances" | "payrolls" | "attendance" | "custodies">(initialSubTab);
  const [search, setSearch] = useState("");

  // Modals
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [showAddAdvModal, setShowAddAdvModal] = useState(false);
  const [showCreatePayrollModal, setShowCreatePayrollModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);

  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);

  // New Employee Form
  const [empName, setEmpName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("المالية");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [baseSalary, setBaseSalary] = useState("10000");
  const [allowanceRate, setAllowanceRate] = useState("50");
  const [allowanceDays, setAllowanceDays] = useState("20");
  const allowancesTotal = (parseFloat(allowanceRate) || 0) * (parseInt(allowanceDays) || 0);

  // Attendance & leave settings for the new employee
  const [dailyHours, setDailyHours] = useState(String(defaultDailyHoursSetting));
  const [workDaysPerMonth, setWorkDaysPerMonth] = useState(String(defaultWorkDaysSetting));
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(String(defaultOtSetting));
  const [annualLeaveEntitlement, setAnnualLeaveEntitlement] = useState("22");

  // لو اتغيرت الإعدادات العامة، حدّث القيم الافتراضية في فورم الموظف الجديد
  useEffect(() => {
    setDailyHours(String(defaultDailyHoursSetting));
    setWorkDaysPerMonth(String(defaultWorkDaysSetting));
    setOvertimeMultiplier(String(defaultOtSetting));
  }, [defaultDailyHoursSetting, defaultWorkDaysSetting, defaultOtSetting]);

  // New Advance Form
  const [advEmpId, setAdvEmpId] = useState("");
  const [advTreasuryId, setAdvTreasuryId] = useState("");
  const [advAmount, setAdvAmount] = useState("");
  const [advInstallments, setAdvInstallments] = useState("1");
  const [advStartMonth, setAdvStartMonth] = useState(new Date().toISOString().slice(0, 7));
  const [advDate, setAdvDate] = useState(new Date().toISOString().split("T")[0]);
  const [advNotes, setAdvNotes] = useState("");
  const [advError, setAdvError] = useState("");
  const [expandedAdvanceId, setExpandedAdvanceId] = useState<number | null>(null);

  // Custody form
  const [showCustodyModal, setShowCustodyModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [selectedCustody, setSelectedCustody] = useState<any>(null);
  const [cstEmpId, setCstEmpId] = useState("");
  const [cstTreasuryId, setCstTreasuryId] = useState("");
  const [cstTitle, setCstTitle] = useState("");
  const [cstAmount, setCstAmount] = useState("");
  const [cstDate, setCstDate] = useState(new Date().toISOString().split("T")[0]);
  const [cstDueDate, setCstDueDate] = useState("");
  const [cstNotes, setCstNotes] = useState("");
  const [cstError, setCstError] = useState("");
  const [settleAmount, setSettleAmount] = useState("");
  const [settleType, setSettleType] = useState<"expense" | "return_cash">("expense");
  const [settleDesc, setSettleDesc] = useState("");
  const [settleTreasuryId, setSettleTreasuryId] = useState("");
  const [settleError, setSettleError] = useState("");

  // New Payroll Form
  const [payEmpId, setPayEmpId] = useState("");
  const [payPeriod, setPayPeriod] = useState(new Date().toISOString().slice(0, 7)); // e.g. 2025-05
  const [payBase, setPayBase] = useState("");
  const [payAllowRate, setPayAllowRate] = useState("0");
  const [payAllowDays, setPayAllowDays] = useState("0");
  const payAllow = ((parseFloat(payAllowRate) || 0) * (parseInt(payAllowDays) || 0)).toString();
  const [payBonus, setPayBonus] = useState("0");
  const [payDed, setPayDed] = useState("0");
  const [payAdvDed, setPayAdvDed] = useState("0");
  const [payOvertimeHours, setPayOvertimeHours] = useState("0");
  const [payAnnualLeave, setPayAnnualLeave] = useState("0");
  const [payOtherLeave, setPayOtherLeave] = useState("0");
  const [payLeaveRatio, setPayLeaveRatio] = useState("1");
  const [payAbsence, setPayAbsence] = useState("0");

  // Pay Modal Form
  const [payTreasuryId, setPayTreasuryId] = useState("");
  const [payError, setPayError] = useState("");

  // Daily attendance board (all employees for selected day)
  const [attWorkDate, setAttWorkDate] = useState(new Date().toISOString().split("T")[0]);
  const [attMonth, setAttMonth] = useState(new Date().toISOString().slice(0, 7));
  const [attDefaultIn, setAttDefaultIn] = useState("09:00");
  const [attDefaultOut, setAttDefaultOut] = useState("18:00");
  const [attFilterEmp, setAttFilterEmp] = useState("");
  const [attRows, setAttRows] = useState<Record<string, { status: string; checkIn: string; checkOut: string; notes: string }>>({});
  const [attSaving, setAttSaving] = useState(false);
  const [attError, setAttError] = useState("");
  const [attSuccess, setAttSuccess] = useState("");

  // Build editable rows for selected day from employees + saved days
  useEffect(() => {
    const map: Record<string, { status: string; checkIn: string; checkOut: string; notes: string }> = {};
    for (const emp of employees) {
      const saved = attendanceDays.find(
        (d) => String(d.employeeId) === String(emp.id) && d.workDate === attWorkDate
      );
      map[String(emp.id)] = {
        status: saved?.status || "",
        checkIn: saved?.checkIn || attDefaultIn,
        checkOut: saved?.checkOut || attDefaultOut,
        notes: saved?.notes || "",
      };
    }
    setAttRows(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employees, attendanceDays, attWorkDate]);

  const dayStats = useMemo(() => {
    const values = Object.values(attRows);
    const present = values.filter((v) => v.status === "present").length;
    const absent = values.filter((v) => v.status === "absent").length;
    const annual = values.filter((v) => v.status === "annual_leave").length;
    const other = values.filter((v) => v.status === "other_leave").length;
    const holiday = values.filter((v) => v.status === "holiday").length;
    const empty = values.filter((v) => !v.status).length;
    return { present, absent, annual, other, holiday, empty, total: employees.length };
  }, [attRows, employees.length]);

  const filteredEmployeesForAtt = employees.filter((e) => {
    if (!attFilterEmp.trim()) return true;
    const q = attFilterEmp.toLowerCase();
    return e.name?.toLowerCase().includes(q) || e.code?.toLowerCase().includes(q);
  });

  const monthDays = useMemo(
    () =>
      attendanceDays
        .filter((d) => String(d.workDate || "").slice(0, 7) === attMonth)
        .sort((a, b) => String(b.workDate).localeCompare(String(a.workDate))),
    [attendanceDays, attMonth]
  );

  const [monthLogEmpFilter, setMonthLogEmpFilter] = useState("");
  const filteredMonthDays = useMemo(
    () =>
      monthDays.filter((d) => !monthLogEmpFilter || String(d.employeeId) === String(monthLogEmpFilter)),
    [monthDays, monthLogEmpFilter]
  );

  const monthEmpOptions = useMemo(() => {
    const ids = new Set(monthDays.map((d) => String(d.employeeId)));
    return employees.filter((e) => ids.has(String(e.id)));
  }, [monthDays, employees]);

  const dayShortHours = (day: any) => {
    if (day.status !== "present") return 0;
    const daily = parseFloat(day.dailyHours || String(defaultDailyHoursSetting) || "9") || defaultDailyHoursSetting;
    const worked = parseFloat(day.workedHours || "0");
    return worked > 0 && worked < daily ? Math.round((daily - worked) * 100) / 100 : 0;
  };

  const printMonthLogRows = () =>
    filteredMonthDays.map((day) => ({
      employeeName: day.employeeName,
      workDate: day.workDate,
      checkIn: day.checkIn || "—",
      checkOut: day.checkOut || "—",
      worked: parseFloat(day.workedHours || "0").toFixed(2),
      regular: parseFloat(day.regularHours || "0").toFixed(2),
      overtime: parseFloat(day.overtimeHours || "0").toFixed(2),
      short: dayShortHours(day).toFixed(2),
      statusLabel:
        day.status === "present"
          ? "حضور"
          : day.status === "absent"
          ? "غياب"
          : day.status === "annual_leave"
          ? "إجازة سنوية"
          : day.status === "other_leave"
          ? "إجازة أخرى"
          : "إجازة رسمية",
    }));

  const monthLogPrintLabel = monthLogEmpFilter
    ? `طباعة ${employees.find((e) => String(e.id) === String(monthLogEmpFilter))?.name || "الموظف"}`
    : "طباعة الشهر كامل";

  const updateAttRow = (empId: string | number, patch: Partial<{ status: string; checkIn: string; checkOut: string; notes: string }>) => {
    setAttRows((prev) => ({
      ...prev,
      [String(empId)]: {
        status: prev[String(empId)]?.status || "",
        checkIn: prev[String(empId)]?.checkIn || attDefaultIn,
        checkOut: prev[String(empId)]?.checkOut || attDefaultOut,
        notes: prev[String(empId)]?.notes || "",
        ...patch,
      },
    }));
  };

  const markAllPresent = () => {
    setAttRows((prev) => {
      const next = { ...prev };
      for (const emp of employees) {
        next[String(emp.id)] = {
          status: "present",
          checkIn: attDefaultIn,
          checkOut: attDefaultOut,
          notes: next[String(emp.id)]?.notes || "",
        };
      }
      return next;
    });
  };

  const handleSaveDayBoard = async () => {
    setAttError("");
    setAttSuccess("");
    setAttSaving(true);
    try {
      const rows = employees
        .map((emp) => {
          const r = attRows[String(emp.id)];
          if (!r || !r.status) return null;
          return {
            employeeId: emp.id,
            status: r.status,
            checkIn: r.status === "present" ? r.checkIn : null,
            checkOut: r.status === "present" ? r.checkOut : null,
            notes: r.notes || null,
          };
        })
        .filter(Boolean);

      if (rows.length === 0) {
        setAttError("حدد حالة لموظف واحد على الأقل قبل الحفظ");
        setAttSaving(false);
        return;
      }

      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_day",
          workDate: attWorkDate,
          rows,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAttSuccess(`تم حفظ حضور ${data.count} موظف ليوم ${attWorkDate}`);
        onRefresh();
      } else {
        setAttError(data.error || "تعذر حفظ الحضور");
      }
    } catch {
      setAttError("حدث خطأ أثناء حفظ الحضور");
    } finally {
      setAttSaving(false);
    }
  };

  const handleDeleteAttendanceDay = async (day: any) => {
    if (!(await confirmDialog(`حذف حضور ${day.employeeName} يوم ${day.workDate}؟`))) return;
    const res = await fetch("/api/attendance", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dayId: day.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف السجل");
  };

  const filteredEmployees = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.code.toLowerCase().includes(search.toLowerCase()) ||
      e.jobTitle.toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteEmployee = async (employee: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف الموظف «${employee.name}»؟ سيتم حذف السلف ومسيرات الرواتب التابعة.`)) return;
    const res = await fetch("/api/employees", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: employee.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف الموظف");
  };

  const handleDeleteAdvance = async (advance: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف السلفة ${advance.advanceNumber}؟ سيتم إعادة مبلغها للخزينة.`)) return;
    const res = await fetch("/api/advances", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: advance.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف السلفة");
  };

  const handleDeletePayroll = async (payroll: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف مسير الراتب ${payroll.payrollNumber}؟`)) return;
    const res = await fetch("/api/payrolls", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: payroll.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف مسير الراتب");
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: empName,
          jobTitle,
          department,
          phone,
          nationalId,
          baseSalary,
          allowanceRate,
          allowanceDays,
          dailyHours,
          workDaysPerMonth,
          overtimeMultiplier,
          annualLeaveEntitlement,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddEmpModal(false);
        setEmpName("");
        setJobTitle("");
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdvError("");
    try {
      const res = await fetch("/api/advances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: advEmpId,
          treasuryId: advTreasuryId,
          amount: advAmount,
          installmentCount: advInstallments,
          startMonth: advStartMonth,
          date: advDate,
          notes: advNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const emp = employees.find((e) => String(e.id) === String(advEmpId));
        const tr = treasuries.find((t) => String(t.id) === String(advTreasuryId));
        const count = Math.max(1, parseInt(advInstallments || "1", 10) || 1);
        const total = parseFloat(advAmount) || 0;
        requestPreview({
          title: "سند صرف سلفة موظف بالأقساط",
          meta: [
            { label: "رقم السلفة", value: data.advance?.advanceNumber || "—" },
            { label: "الموظف", value: emp?.name || "—" },
            { label: "الخزينة", value: tr?.name || "—" },
            { label: "عدد الأقساط", value: String(count) },
            { label: "بداية الخصم", value: advStartMonth },
            { label: "التاريخ", value: advDate },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [
            { k: "قيمة السلفة", v: total },
            { k: "قيمة القسط تقريباً", v: count > 0 ? total / count : total },
          ],
          summary: [{ label: "قيمة السلفة", value: num(advAmount), tone: "debit", highlight: true }],
          footerNote: advNotes || undefined,
        });
        setShowAddAdvModal(false);
        setAdvAmount("");
        setAdvInstallments("1");
        onRefresh();
      } else {
        setAdvError(data.error);
      }
    } catch (err) {
      setAdvError("حدث خطأ أثناء صرف السلفة");
    }
  };

  const handleCreateCustody = async (e: React.FormEvent) => {
    e.preventDefault();
    setCstError("");
    try {
      const res = await fetch("/api/custodies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          employeeId: cstEmpId,
          treasuryId: cstTreasuryId,
          title: cstTitle,
          amount: cstAmount,
          date: cstDate,
          dueDate: cstDueDate || null,
          notes: cstNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const emp = employees.find((x) => String(x.id) === String(cstEmpId));
        const tr = treasuries.find((x) => String(x.id) === String(cstTreasuryId));
        requestPreview({
          title: "سند صرف عهدة",
          meta: [
            { label: "رقم العهدة", value: data.custody?.custodyNumber || "—" },
            { label: "الموظف", value: emp?.name || "—" },
            { label: "الخزينة", value: tr?.name || "—" },
            { label: "بيان العهدة", value: cstTitle },
            { label: "التاريخ", value: cstDate },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: "قيمة العهدة", v: parseFloat(cstAmount) || 0 }],
          summary: [{ label: "قيمة العهدة", value: num(cstAmount), tone: "debit", highlight: true }],
        });
        setShowCustodyModal(false);
        setCstTitle("");
        setCstAmount("");
        setCstNotes("");
        onRefresh();
      } else {
        setCstError(data.error || "تعذر صرف العهدة");
      }
    } catch {
      setCstError("حدث خطأ أثناء صرف العهدة");
    }
  };

  const handleSettleCustody = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettleError("");
    try {
      const res = await fetch("/api/custodies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "settle",
          custodyId: selectedCustody?.id,
          amount: settleAmount,
          type: settleType,
          description: settleDesc,
          treasuryId: settleTreasuryId || selectedCustody?.treasuryId,
          date: new Date().toISOString().split("T")[0],
        }),
      });
      const data = await res.json();
      if (data.success) {
        requestPreview({
          title: settleType === "return_cash" ? "سند استرداد من العهدة" : "سند تصفية عهدة (مصروف)",
          meta: [
            { label: "رقم العهدة", value: selectedCustody?.custodyNumber || "—" },
            { label: "الموظف", value: selectedCustody?.employeeName || "—" },
            { label: "البيان", value: settleDesc },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: settleType === "return_cash" ? "مبلغ مسترد للخزينة" : "مبلغ مصروف من العهدة", v: parseFloat(settleAmount) || 0 }],
          summary: [{ label: "المبلغ", value: num(settleAmount), tone: settleType === "return_cash" ? "credit" : "debit", highlight: true }],
        });
        setShowSettleModal(false);
        setSelectedCustody(null);
        setSettleAmount("");
        setSettleDesc("");
        onRefresh();
      } else {
        setSettleError(data.error || "تعذر تنفيذ التصفية");
      }
    } catch {
      setSettleError("حدث خطأ أثناء تصفية العهدة");
    }
  };

  const handleDeleteCustody = async (c: any) => {
    if (!(await confirmDialog(`هل أنت متأكد من حذف العهدة ${c.custodyNumber}؟`))) return;
    const res = await fetch("/api/custodies", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id }),
    });
    const data = await res.json();
    if (data.success) onRefresh();
    else await showAlert(data.error || "تعذر حذف العهدة");
  };

  const handleCreatePayrollSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const attForPay = attendance.find(
        (a: any) => String(a.employeeId) === String(payEmpId) && a.monthPeriod === payPeriod
      );
      const res = await fetch("/api/payrolls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          employeeId: payEmpId,
          monthPeriod: payPeriod,
          baseSalary: payBase,
          allowanceRate: payAllowRate,
          allowanceDays: payAllowDays,
          regularHours: attForPay?.regularHours || 0,
          workedHours: attForPay?.workedHours || 0,
          shortHours: attForPay?.shortHours || 0,
          presentDays: attForPay?.presentDays || 0,
          holidayDays: attForPay?.holidayDays || 0,
          overtimeHours: payOvertimeHours,
          annualLeaveDays: payAnnualLeave,
          otherLeaveDays: payOtherLeave,
          otherLeaveRatio: payLeaveRatio,
          absenceDays: payAbsence,
          bonuses: payBonus,
          deductions: payDed,
          advanceDeduction: payAdvDed,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const emp = employees.find((e) => String(e.id) === String(payEmpId));
        requestPreview({
          title: "قسيمة راتب موظف",
          orientation: "landscape",
          meta: [
            { label: "الموظف", value: emp?.name || "—" },
            { label: "الشهر", value: payPeriod },
            { label: "رقم السند", value: data.payroll?.payrollNumber || "—" },
          ],
          columns: [
            { header: "البيان", render: (r) => r.k },
            { header: "التفصيل", align: "center", render: (r) => r.d },
            { header: "المبلغ", align: "left", render: (r) => num(r.v) },
          ],
          rows: [
            { k: "الراتب الأساسي", d: "-", v: parseFloat(payBase) || 0 },
            {
              k: "البدلات",
              d: `${parseInt(payAllowDays) || 0} يوم × ${num(parseFloat(payAllowRate) || 0, 0)}`,
              v: (parseFloat(payAllowRate) || 0) * (parseInt(payAllowDays) || 0),
            },
            {
              k: "الساعات الإضافية",
              d: `${num(parseFloat(payOvertimeHours) || 0, 1)} ساعة × ${num(payrollPreview?.hourlyRate || 0)}`,
              v: payrollPreview?.overtimeAmount || 0,
            },
            { k: "المكافآت والحوافز", d: "-", v: parseFloat(payBonus) || 0 },
            {
              k: "خصم الإجازات",
              d: `سنوي ${parseInt(payAnnualLeave) || 0} يوم • أخرى ${num(parseFloat(payOtherLeave) || 0, 1)}×${payLeaveRatio}`,
              v: -(payrollPreview?.leaveDeduction || 0),
            },
            { k: "خصم السلفة والجزاءات", d: "-", v: -((parseFloat(payDed) || 0) + (parseFloat(payAdvDed) || 0)) },
          ],
          summary: [{ label: "صافي الراتب المستحق", value: num(payrollPreview?.netSalary || 0), highlight: true }],
          footerNote: `أجر اليوم: ${num(payrollPreview?.dailyRate || 0)} — أجر الساعة: ${num(payrollPreview?.hourlyRate || 0)}`,
        });
        setShowCreatePayrollModal(false);
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePayPayrollSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");
    try {
      const res = await fetch("/api/payrolls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay",
          payrollId: selectedPayroll.id,
          treasuryId: payTreasuryId,
          paidDate: new Date().toISOString().split("T")[0],
        }),
      });
      const data = await res.json();
      if (data.success) {
        const tr = treasuries.find((t) => String(t.id) === String(payTreasuryId));
        requestPreview({
          title: "سند صرف راتب",
          meta: [
            { label: "رقم السند", value: selectedPayroll?.payrollNumber || "—" },
            { label: "الموظف", value: selectedPayroll?.employeeName || "—" },
            { label: "الشهر", value: selectedPayroll?.monthPeriod || "—" },
            { label: "الخزينة", value: tr?.name || "—" },
            { label: "تاريخ الصرف", value: new Date().toISOString().split("T")[0] },
          ],
          columns: [
            { header: "البند", render: (r) => r.k },
            { header: "القيمة", align: "left", render: (r) => num(r.v) },
          ],
          rows: [{ k: "صافي الراتب المصروف", v: parseFloat(selectedPayroll?.netSalary) || 0 }],
          summary: [{ label: "صافي الراتب المصروف", value: num(selectedPayroll?.netSalary), tone: "debit", highlight: true }],
        });
        setShowPayModal(false);
        onRefresh();
      } else {
        setPayError(data.error);
      }
    } catch (err) {
      setPayError("حدث خطأ أثناء صرف الراتب");
    }
  };

  // إجمالي المتبقي من كل سلف الموظف
  const outstandingAdvanceFor = (empId: string | number) =>
    advances
      .filter((a: any) => String(a.employeeId) === String(empId) && a.status !== "fully_paid")
      .reduce(
        (sum: number, a: any) => sum + (parseFloat(a.amount || "0") - parseFloat(a.repaidAmount || "0")),
        0
      );

  // القسط المستحق لهذا الشهر (أو أول قسط غير مسدد)
  const dueInstallmentFor = (empId: string | number, monthPeriod: string) => {
    let total = 0;
    advances
      .filter((a: any) => String(a.employeeId) === String(empId) && a.status !== "fully_paid")
      .forEach((a: any) => {
        const insts = a.installments || [];
        const dueThisMonth = insts.find((i: any) => i.dueMonth === monthPeriod && i.status !== "paid");
        const firstOpen = insts.find((i: any) => i.status !== "paid");
        const target = dueThisMonth || firstOpen;
        if (target) {
          total += Math.max(0, parseFloat(target.amount || "0") - parseFloat(target.paidAmount || "0"));
        }
      });
    return total;
  };

  const onSelectEmpForPayroll = (empId: string) => {
    setPayEmpId(empId);
    const emp = employees.find((e) => e.id.toString() === empId);
    if (emp) {
      setPayBase(emp.baseSalary);
      setPayAllowRate(emp.allowanceRate || "0");
      setPayAllowDays(String(emp.allowanceDays || 0));

      // حضّر الإضافي من ملخص الحضور الشهري
      const att = attendance.find((a: any) => String(a.employeeId) === String(empId) && a.monthPeriod === payPeriod);
      setPayOvertimeHours(att ? String(att.overtimeHours || "0") : "0");
      setPayAnnualLeave(att ? String(att.annualLeaveDays || "0") : "0");
      setPayOtherLeave(att ? String(att.otherLeaveDays || "0") : "0");
      setPayAbsence(att ? String(att.absenceDays || "0") : "0");

      // خصم قسط السلفة المستحق لهذا الشهر تلقائياً
      const due = dueInstallmentFor(empId, payPeriod);
      setPayAdvDed(due > 0 ? due.toFixed(2) : "0");
    }
  };

  // Live payroll preview using the shared calculation library
  const payrollEmployee = employees.find((e) => e.id.toString() === payEmpId) || null;
  const payrollOutstanding = payEmpId ? outstandingAdvanceFor(payEmpId) : 0;
  const payrollDueInstallment = payEmpId ? dueInstallmentFor(payEmpId, payPeriod) : 0;
  const monthAttendance = attendance.find(
    (a: any) => String(a.employeeId) === String(payEmpId) && a.monthPeriod === payPeriod
  );
  const payrollPreview = payrollEmployee
    ? (() => {
        const annualDays = parseInt(payAnnualLeave || "0", 10) || parseInt(monthAttendance?.annualLeaveDays || "0", 10) || 0;
        const currentBal = payrollEmployee.annualLeaveBalance ?? 22;
        const balanceBefore = currentBal + annualDays;
        return computePayroll({
          baseSalary: parseFloat(payBase || "0") || 0,
          dailyHours: parseFloat(payrollEmployee.dailyHours || String(defaultDailyHoursSetting) || "9") || defaultDailyHoursSetting,
          workDaysPerMonth: payrollEmployee.workDaysPerMonth ?? defaultWorkDaysSetting,
          overtimeMultiplier: parseFloat(payrollEmployee.overtimeMultiplier || String(defaultOtSetting) || "1.5") || defaultOtSetting,
          allowanceRate: parseFloat(payAllowRate || "0") || 0,
          allowanceDays: parseInt(payAllowDays || "0", 10) || 0,
          bonuses: parseFloat(payBonus || "0") || 0,
          regularHours: parseFloat(monthAttendance?.regularHours || "0") || 0,
          overtimeHours:
            payOvertimeHours !== "" && payOvertimeHours !== undefined
              ? parseFloat(payOvertimeHours || "0") || 0
              : parseFloat(monthAttendance?.overtimeHours || "0") || 0,
          shortHours: parseFloat(monthAttendance?.shortHours || "0") || 0,
          presentDays: parseInt(monthAttendance?.presentDays || "0", 10) || 0,
          holidayDays: parseInt(monthAttendance?.holidayDays || "0", 10) || 0,
          annualLeaveDays: annualDays,
          annualLeaveBalance: balanceBefore,
          otherLeaveDays: parseFloat(payOtherLeave || "0") || parseFloat(monthAttendance?.otherLeaveDays || "0") || 0,
          otherLeaveRatio: 1,
          absenceDays: parseFloat(payAbsence || "0") || parseFloat(monthAttendance?.absenceDays || "0") || 0,
          deductions: parseFloat(payDed || "0") || 0,
          advanceDeduction: parseFloat(payAdvDed || "0") || 0,
          payFromAttendance: true,
        });
      })()
    : null;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-indigo-600" />
            <span>إدارة الموظفين والأجور والسُلف</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            سجل الموظفين، مسير الرواتب الشهرية، وخصومات السُلف من الخزينة
          </p>
        </div>

        {/* Sub Navigation */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            onClick={() => setActiveTab("directory")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "directory" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            الموظفين ({employees.length})
          </button>
          <button
            onClick={() => setActiveTab("payrolls")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "payrolls" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            مسير الرواتب
          </button>
          <button
            onClick={() => setActiveTab("advances")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "advances" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            السُلف بالأقساط
          </button>
          <button
            onClick={() => setActiveTab("custodies")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "custodies" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            العهد
          </button>
          <button
            onClick={() => {
              setActiveTab("attendance");
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeSubTab === "attendance" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            الحضور والإضافيات والإجازات
          </button>
        </div>
      </div>

      {/* Subtab 1: Directory */}
      {activeSubTab === "directory" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200/80">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="البحث باسم الموظف، المسمى الوظيفي..."
                className="w-full pr-9 pl-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <PrintButton
                tone="dark"
                label="طباعة قائمة الموظفين"
                options={{
                  title: "قائمة الموظفين والأجور الأساسية",
                  subtitle: "بيانات الرواتب والبدلات وأرصدة الإجازات السنوية",
                  orientation: "landscape",
                  columns: [
                    { header: "#", align: "center", render: (_r, i) => String(i + 1) },
                    { header: "الكود", render: (e) => e.code },
                    { header: "الاسم", render: (e) => e.name },
                    { header: "الوظيفة", render: (e) => e.jobTitle },
                    { header: "القسم", render: (e) => e.department || "-" },
                    { header: "الأساسي", align: "left", render: (e) => num(e.baseSalary) },
                    { header: "البدل (مبلغ×أيام)", align: "left", render: (e) => `${num(e.allowances)} (${e.allowanceDays || 0}×${num(e.allowanceRate, 0)})` },
                    { header: "الإجمالي", align: "left", render: (e) => num(parseFloat(e.baseSalary || "0") + parseFloat(e.allowances || "0")) },
                    { header: "إجازة متبقية", align: "center", render: (e) => `${e.annualLeaveBalance ?? 22}/${e.annualLeaveEntitlement ?? 22}` },
                  ],
                  rows: filteredEmployees,
                  summary: [
                    { label: "عدد الموظفين", value: String(filteredEmployees.length), highlight: true },
                    { label: "إجمالي الأجور", value: num(filteredEmployees.reduce((a: number, e: any) => a + parseFloat(e.baseSalary || "0") + parseFloat(e.allowances || "0"), 0)), tone: "debit" },
                  ],
                }}
              />
              <button
                onClick={() => setShowAddEmpModal(true)}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة موظف جديد</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.map((emp) => {
              const base = parseFloat(emp.baseSalary || "0");
              const allow = parseFloat(emp.allowances || "0");
              const totalSal = base + allow;

              return (
                <div key={emp.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        {emp.code}
                      </span>
                      <h3 className="font-extrabold text-slate-900 text-base mt-2">{emp.name}</h3>
                      <p className="text-xs text-slate-500 font-medium">{emp.jobTitle} • {emp.department}</p>
                    </div>

                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="نشط" />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-50 rounded-lg p-2">
                      <span className="text-slate-400 block">الأساسي</span>
                      <span className="font-bold text-slate-800">{fmt(base)} {currencySymbol}</span>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2">
                      <span className="text-slate-400 block">البدل ({emp.allowanceDays || 0} يوم × {fmt(parseFloat(emp.allowanceRate || "0"))})</span>
                      <span className="font-bold text-indigo-700">{fmt(allow)} {currencySymbol}</span>
                    </div>
                    <div className="bg-indigo-50 rounded-lg p-2">
                      <span className="text-indigo-600 block">رصيد الإجازة السنوية</span>
                      <span className="font-black text-indigo-800">
                        {emp.annualLeaveBalance ?? 22} متبقي / {emp.annualLeaveEntitlement ?? 22}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2">
                      <span className="text-slate-400 block">أجر اليوم / الساعة</span>
                      <span className="font-bold text-slate-800">
                        {(base / (emp.workDaysPerMonth || 30)).toFixed(0)} / {(base / (emp.workDaysPerMonth || 30) / (parseFloat(emp.dailyHours || "9") || 9)).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-end text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">الراتب الإجمالي</span>
                      <span className="font-black text-slate-900 text-sm">
                        {fmt(totalSal)} {currencySymbol}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          onSelectEmpForPayroll(emp.id.toString());
                          setShowCreatePayrollModal(true);
                        }}
                        className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold px-3 py-1.5 rounded-lg text-xs transition"
                      >
                        إعداد مسير راتب
                      </button>
                      <button
                        onClick={() => handleDeleteEmployee(emp)}
                        title="حذف الموظف"
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtab 2: Payrolls */}
      {activeSubTab === "payrolls" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-sm">مسير الرواتب والأجور المسجلة</h3>
            <div className="flex items-center gap-2">
              <PrintButton
                tone="dark"
                size="xs"
                label="طباعة مسير الرواتب"
                options={{
                  title: "مسير الرواتب والأجور الشهري",
                  subtitle: "الأساسي والبدلات والإضافيات وخصومات الإجازات وصافي الراتب",
                  orientation: "landscape",
                  columns: [
                    { header: "رقم السند", render: (p) => p.payrollNumber },
                    { header: "الموظف", render: (p) => p.employeeName },
                    { header: "الشهر", align: "center", render: (p) => p.monthPeriod },
                    { header: "الأساسي", align: "left", render: (p) => num(p.baseSalary) },
                    { header: "البدل", align: "left", render: (p) => num(p.allowances) },
                    { header: "إضافي (ساعة)", align: "center", render: (p) => `${num(p.overtimeHours, 1)}` },
                    { header: "قيمة إضافي", align: "left", render: (p) => num(p.overtimeAmount) },
                    { header: "مكافآت", align: "left", render: (p) => num(p.bonuses) },
                    { header: "خصم إجازات", align: "left", render: (p) => num(p.leaveDeduction) },
                    { header: "خصم سلفة/جزاءات", align: "left", render: (p) => num(parseFloat(p.deductions || "0") + parseFloat(p.advanceDeduction || "0")) },
                    { header: "الصافي", align: "left", render: (p) => num(p.netSalary) },
                    { header: "الحالة", align: "center", render: (p) => (p.status === "paid" ? "مصروف" : "مسودة") },
                  ],
                  rows: payrolls,
                  summary: [
                    { label: "عدد المسيرات", value: String(payrolls.length), highlight: true },
                    { label: "إجمالي الإضافيات", value: num(payrolls.reduce((a: number, p: any) => a + parseFloat(p.overtimeAmount || "0"), 0)), tone: "credit" },
                    { label: "إجمالي خصم الإجازات", value: num(payrolls.reduce((a: number, p: any) => a + parseFloat(p.leaveDeduction || "0"), 0)), tone: "debit" },
                    { label: "إجمالي صافي الرواتب", value: num(payrolls.reduce((a: number, p: any) => a + parseFloat(p.netSalary || "0"), 0)), highlight: true },
                  ],
                }}
              />
              <button
                onClick={() => {
                  if (employees.length > 0) onSelectEmpForPayroll(employees[0].id.toString());
                  setShowCreatePayrollModal(true);
                }}
                className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>إعداد مسير راتب شهر</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3.5">رقم السند</th>
                  <th className="p-3.5">اسم الموظف</th>
                  <th className="p-3.5">الفترة/الشهر</th>
                  <th className="p-3.5">الأساسي</th>
                  <th className="p-3.5">البدل (مبلغ × أيام)</th>
                  <th className="p-3.5 text-emerald-700">إضافيات</th>
                  <th className="p-3.5 text-emerald-700">مكافآت</th>
                  <th className="p-3.5 text-rose-700">خصم إجازات</th>
                  <th className="p-3.5 text-rose-700">خصم سلفة/جزاءات</th>
                  <th className="p-3.5">صافي الراتب</th>
                  <th className="p-3.5">الحالة</th>
                  <th className="p-3.5 text-center">العمليات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {payrolls.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="p-8 text-center text-slate-400">لا يوجد مسير رواتب مسجل</td>
                  </tr>
                ) : (
                  payrolls.map((p) => {
                    const base = parseFloat(p.baseSalary || "0");
                    const allow = parseFloat(p.allowances || "0");
                    const bon = parseFloat(p.bonuses || "0");
                    const ded = parseFloat(p.deductions || "0") + parseFloat(p.advanceDeduction || "0");
                    const net = parseFloat(p.netSalary || "0");

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5 font-mono font-extrabold text-indigo-600">{p.payrollNumber}</td>
                        <td className="p-3.5 font-bold text-slate-900 text-sm">{p.employeeName}</td>
                        <td className="p-3.5 font-mono">{p.monthPeriod}</td>
                        <td className="p-3.5 font-bold">{fmt(base)} {currencySymbol}</td>
                        <td className="p-3.5 font-bold text-indigo-700">
                          {fmt(allow)} {currencySymbol}
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {(p.allowanceDays || 0)} يوم × {fmt(parseFloat(p.allowanceRate || "0"))}
                          </span>
                        </td>
                        <td className="p-3.5 text-emerald-700 font-bold">
                          +{fmt(parseFloat(p.overtimeAmount || "0"))}
                          <span className="block text-[10px] text-slate-400 font-normal">{parseFloat(p.overtimeHours || "0").toFixed(1)} ساعة</span>
                        </td>
                        <td className="p-3.5 text-emerald-700 font-bold">+{fmt(bon)}</td>
                        <td className="p-3.5 text-rose-700 font-bold">
                          -{fmt(parseFloat(p.leaveDeduction || "0"))}
                          <span className="block text-[10px] text-slate-400 font-normal">
                            سنوي {p.annualLeaveDays || 0} • أخرى {parseFloat(p.otherLeaveDays || "0").toFixed(1)}×{parseFloat(p.otherLeaveRatio || "1")}
                          </span>
                        </td>
                        <td className="p-3.5 text-rose-700 font-bold">-{fmt(ded)}</td>
                        <td className="p-3.5 font-black text-slate-900 text-sm">
                          {fmt(net)} {currencySymbol}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              p.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {p.status === "paid" ? "تم الصرف" : "مسودة معتمدة"}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          {p.status !== "paid" && (
                            <button
                              onClick={() => {
                                setSelectedPayroll(p);
                                if (treasuries.length > 0) setPayTreasuryId(treasuries[0].id.toString());
                                setShowPayModal(true);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition"
                            >
                              صرف الراتب الآن
                            </button>
                          )}
                          <PrintButton
                            size="icon"
                            tone="indigo"
                            title="طباعة قسيمة الراتب"
                            options={{
                              title: "قسيمة راتب موظف",
                              orientation: "landscape",
                              meta: [
                                { label: "الموظف", value: p.employeeName },
                                { label: "كود الموظف", value: p.employeeCode || "-" },
                                { label: "الوظيفة", value: p.employeeJob || "-" },
                                { label: "الشهر", value: p.monthPeriod },
                                { label: "الحالة", value: p.status === "paid" ? "تم الصرف" : "مسودة" },
                              ],
                              columns: [
                                { header: "البيان", render: (r) => r.k },
                                { header: "التفصيل", align: "center", render: (r) => r.d },
                                { header: "المبلغ", align: "left", render: (r) => num(r.v) },
                              ],
                              rows: [
                                { k: "الراتب الأساسي", d: "-", v: parseFloat(p.baseSalary || "0") },
                                { k: "البدلات", d: `${p.allowanceDays || 0} يوم × ${num(p.allowanceRate)}`, v: parseFloat(p.allowances || "0") },
                                { k: "الساعات الإضافية", d: `${num(p.overtimeHours, 1)} ساعة × ${num(p.hourlyRate)} أجر ساعة`, v: parseFloat(p.overtimeAmount || "0") },
                                { k: "المكافآت والحوافز", d: "-", v: parseFloat(p.bonuses || "0") },
                                { k: "خصم الإجازات", d: `سنوي ${p.annualLeaveDays || 0} يوم • أخرى ${num(p.otherLeaveDays, 1)}×${num(p.otherLeaveRatio, 1)}`, v: -parseFloat(p.leaveDeduction || "0") },
                                { k: "خصم السلفة والجزاءات", d: "-", v: -(parseFloat(p.deductions || "0") + parseFloat(p.advanceDeduction || "0")) },
                              ],
                              summary: [
                                { label: "صافي الراتب المستحق", value: num(p.netSalary), highlight: true },
                              ],
                              footerNote: `أجر اليوم: ${num(p.dailyRate)} — أجر الساعة: ${num(p.hourlyRate)}`,
                            }}
                          />
                          <button
                            onClick={() => handleDeletePayroll(p)}
                            title="حذف مسير الراتب"
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab 3: Advances with installments */}
      {activeSubTab === "advances" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">السُلف بالأقساط</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">كل سلفة تتقسم لأقساط شهرية وتُخصم تلقائياً من مسير الراتب</p>
            </div>
            <div className="flex items-center gap-2">
              <PrintButton
                tone="dark"
                size="xs"
                label="طباعة كشف السُلف"
                options={{
                  title: "كشف السُلف بالأقساط",
                  columns: [
                    { header: "رقم السلفة", render: (a) => a.advanceNumber },
                    { header: "الموظف", render: (a) => a.employeeName },
                    { header: "المبلغ", align: "left", render: (a) => num(a.amount) },
                    { header: "عدد الأقساط", align: "center", render: (a) => String(a.installmentCount || 1) },
                    { header: "قيمة القسط", align: "left", render: (a) => num(a.installmentAmount) },
                    { header: "المسدد", align: "left", render: (a) => num(a.repaidAmount) },
                    { header: "المتبقي", align: "left", render: (a) => num(parseFloat(a.amount || "0") - parseFloat(a.repaidAmount || "0")) },
                    { header: "الحالة", align: "center", render: (a) => (a.status === "fully_paid" ? "مسددة" : "قائمة") },
                  ],
                  rows: advances,
                  summary: [
                    { label: "عدد السُلف", value: String(advances.length), highlight: true },
                    { label: "إجمالي المتبقي", value: num(advances.reduce((a: number, x: any) => a + parseFloat(x.amount || "0") - parseFloat(x.repaidAmount || "0"), 0)), tone: "debit" },
                  ],
                }}
              />
              <button
                onClick={() => {
                  if (employees.length > 0) setAdvEmpId(employees[0].id.toString());
                  if (treasuries.length > 0) setAdvTreasuryId(treasuries[0].id.toString());
                  setShowAddAdvModal(true);
                }}
                className="flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>صرف سلفة جديدة</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3.5">رقم السلفة</th>
                  <th className="p-3.5">الموظف</th>
                  <th className="p-3.5">المبلغ</th>
                  <th className="p-3.5">الأقساط</th>
                  <th className="p-3.5">قيمة القسط</th>
                  <th className="p-3.5 text-emerald-700">المسدد</th>
                  <th className="p-3.5 text-rose-700">المتبقي</th>
                  <th className="p-3.5">الحالة</th>
                  <th className="p-3.5 text-center">تفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {advances.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">لا توجد سُلف مسجلة</td>
                  </tr>
                ) : (
                  advances.map((a) => {
                    const total = parseFloat(a.amount || "0");
                    const repaid = parseFloat(a.repaidAmount || "0");
                    const rem = total - repaid;
                    const open = expandedAdvanceId === a.id;
                    return (
                      <>
                        <tr key={a.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3.5 font-mono font-extrabold text-amber-600">{a.advanceNumber}</td>
                          <td className="p-3.5 font-bold text-slate-900 text-sm">{a.employeeName}</td>
                          <td className="p-3.5 font-black text-slate-900">{fmt(total)} {currencySymbol}</td>
                          <td className="p-3.5 font-bold">{a.installmentCount || 1}</td>
                          <td className="p-3.5 font-bold">{fmt(parseFloat(a.installmentAmount || "0"))} {currencySymbol}</td>
                          <td className="p-3.5 font-bold text-emerald-600">{fmt(repaid)} {currencySymbol}</td>
                          <td className="p-3.5 font-bold text-rose-600">{fmt(rem)} {currencySymbol}</td>
                          <td className="p-3.5">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${a.status === "fully_paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                              {a.status === "fully_paid" ? "مسددة بالكامل" : "قائمة بالأقساط"}
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setExpandedAdvanceId(open ? null : a.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                              >
                                {open ? "إخفاء" : "الأقساط"}
                              </button>
                              <button onClick={() => handleDeleteAdvance(a)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr key={`inst-${a.id}`}>
                            <td colSpan={9} className="bg-slate-50 p-3">
                              <div className="overflow-x-auto">
                                <table className="w-full text-right text-[11px]">
                                  <thead>
                                    <tr className="text-slate-500 font-bold border-b border-slate-200">
                                      <th className="p-2">رقم القسط</th>
                                      <th className="p-2">شهر الاستحقاق</th>
                                      <th className="p-2">قيمة القسط</th>
                                      <th className="p-2">المسدد</th>
                                      <th className="p-2">الحالة</th>
                                      <th className="p-2">تاريخ السداد</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(a.installments || []).map((inst: any) => (
                                      <tr key={inst.id} className="border-b border-slate-100">
                                        <td className="p-2 font-bold">{inst.installmentNo}</td>
                                        <td className="p-2 font-mono">{inst.dueMonth}</td>
                                        <td className="p-2 font-bold">{fmt(parseFloat(inst.amount || "0"))} {currencySymbol}</td>
                                        <td className="p-2 text-emerald-700 font-bold">{fmt(parseFloat(inst.paidAmount || "0"))} {currencySymbol}</td>
                                        <td className="p-2">
                                          <span className={`px-2 py-0.5 rounded-full font-bold ${inst.status === "paid" ? "bg-emerald-100 text-emerald-700" : inst.status === "partial" ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-600"}`}>
                                            {inst.status === "paid" ? "مسدد" : inst.status === "partial" ? "جزئي" : "مستحق"}
                                          </span>
                                        </td>
                                        <td className="p-2 font-mono">{inst.paidDate || "—"}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab: Custodies */}
      {activeSubTab === "custodies" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">قسم العهد</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">صرف عهدة للموظف، ثم تصفيتها كمصروف أو استرداد نقدي للخزينة</p>
            </div>
            <div className="flex items-center gap-2">
              <PrintButton
                tone="dark"
                size="xs"
                label="طباعة كشف العهد"
                options={{
                  title: "كشف العهد",
                  columns: [
                    { header: "رقم العهدة", render: (c) => c.custodyNumber },
                    { header: "الموظف", render: (c) => c.employeeName },
                    { header: "البيان", render: (c) => c.title },
                    { header: "المبلغ", align: "left", render: (c) => num(c.amount) },
                    { header: "المصروف/المصفى", align: "left", render: (c) => num(c.settledAmount) },
                    { header: "المتبقي", align: "left", render: (c) => num(c.remainingAmount) },
                    { header: "الحالة", align: "center", render: (c) => (c.status === "closed" ? "مغلقة" : c.status === "partial" ? "جزئية" : "مفتوحة") },
                  ],
                  rows: custodies,
                  summary: [
                    { label: "عدد العهد", value: String(custodies.length), highlight: true },
                    { label: "إجمالي المتبقي", value: num(custodies.reduce((s: number, c: any) => s + parseFloat(c.remainingAmount || "0"), 0)), tone: "debit" },
                  ],
                }}
              />
              <button
                onClick={() => {
                  if (employees.length > 0) setCstEmpId(employees[0].id.toString());
                  if (treasuries.length > 0) setCstTreasuryId(treasuries[0].id.toString());
                  setShowCustodyModal(true);
                }}
                className="flex items-center gap-1 bg-teal-600 hover:bg-teal-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>صرف عهدة جديدة</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="p-3.5">رقم العهدة</th>
                  <th className="p-3.5">الموظف</th>
                  <th className="p-3.5">البيان</th>
                  <th className="p-3.5">الخزينة</th>
                  <th className="p-3.5">المبلغ</th>
                  <th className="p-3.5 text-emerald-700">تم تسويته</th>
                  <th className="p-3.5 text-rose-700">المتبقي</th>
                  <th className="p-3.5">الحالة</th>
                  <th className="p-3.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {custodies.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-slate-400">لا توجد عهد مسجلة</td></tr>
                ) : (
                  custodies.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="p-3.5 font-mono font-extrabold text-teal-700">{c.custodyNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{c.employeeName}</td>
                      <td className="p-3.5 font-semibold">{c.title}</td>
                      <td className="p-3.5 text-blue-700 font-bold">{c.treasuryName}</td>
                      <td className="p-3.5 font-black">{fmt(parseFloat(c.amount || "0"))} {currencySymbol}</td>
                      <td className="p-3.5 text-emerald-700 font-bold">{fmt(parseFloat(c.settledAmount || "0"))} {currencySymbol}</td>
                      <td className="p-3.5 text-rose-700 font-bold">{fmt(parseFloat(c.remainingAmount || "0"))} {currencySymbol}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${c.status === "closed" ? "bg-emerald-100 text-emerald-800" : c.status === "partial" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>
                          {c.status === "closed" ? "مغلقة" : c.status === "partial" ? "جزئية" : "مفتوحة"}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {c.status !== "closed" && (
                            <button
                              onClick={() => {
                                setSelectedCustody(c);
                                setSettleAmount(String(c.remainingAmount || "0"));
                                setSettleTreasuryId(String(c.treasuryId || ""));
                                setSettleType("expense");
                                setSettleDesc("");
                                setShowSettleModal(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold"
                            >
                              تصفية
                            </button>
                          )}
                          <button onClick={() => handleDeleteCustody(c)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab 4: Organized daily attendance board */}
      {activeSubTab === "attendance" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock3 className="w-5 h-5 text-indigo-600" />
                  سجل الحضور والانصراف اليومي
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  اختر اليوم وسجّل حضور/انصراف كل الموظفين دفعة واحدة — الراتب يتحسب من الساعات تلقائيًا
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">يوم التسجيل</label>
                  <input type="date" value={attWorkDate} onChange={(e) => { setAttWorkDate(e.target.value); setAttMonth(e.target.value.slice(0, 7)); }} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">حضور افتراضي</label>
                  <input type="time" value={attDefaultIn} onChange={(e) => setAttDefaultIn(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">انصراف افتراضي</label>
                  <input type="time" value={attDefaultOut} onChange={(e) => setAttDefaultOut(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">بحث موظف</label>
                  <input value={attFilterEmp} onChange={(e) => setAttFilterEmp(e.target.value)} placeholder="اسم / كود" className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" onClick={markAllPresent} className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs">تحضير الكل</button>
              <button type="button" onClick={() => {
                setAttRows((prev) => {
                  const next = { ...prev };
                  for (const emp of employees) next[String(emp.id)] = { status: "absent", checkIn: attDefaultIn, checkOut: attDefaultOut, notes: next[String(emp.id)]?.notes || "" };
                  return next;
                });
              }} className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs">الكل غياب</button>
              <button type="button" onClick={() => {
                setAttRows((prev) => {
                  const next = { ...prev };
                  for (const emp of employees) next[String(emp.id)] = { status: "holiday", checkIn: attDefaultIn, checkOut: attDefaultOut, notes: "إجازة رسمية" };
                  return next;
                });
              }} className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs">الكل إجازة رسمية</button>
              <button type="button" onClick={handleSaveDayBoard} disabled={attSaving} className="mr-auto flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs">
                <Save className="w-4 h-4" />
                {attSaving ? "جاري الحفظ..." : "حفظ حضور اليوم"}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 md:grid-cols-6 gap-2 text-[11px]">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2"><span className="text-slate-500 block">الإجمالي</span><b>{dayStats.total}</b></div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2"><span className="text-emerald-700 block">حضور</span><b>{dayStats.present}</b></div>
              <div className="rounded-xl bg-rose-50 border border-rose-100 p-2"><span className="text-rose-700 block">غياب</span><b>{dayStats.absent}</b></div>
              <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-2"><span className="text-indigo-700 block">سنوية</span><b>{dayStats.annual}</b></div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-2"><span className="text-amber-700 block">أخرى</span><b>{dayStats.other}</b></div>
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-2"><span className="text-blue-700 block">رسمية</span><b>{dayStats.holiday}</b></div>
            </div>

            {attError && <div className="mt-3 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">{attError}</div>}
            {attSuccess && <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold">{attSuccess}</div>}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3">الموظف</th>
                    <th className="p-3">الحالة</th>
                    <th className="p-3">حضور</th>
                    <th className="p-3">انصراف</th>
                    <th className="p-3">الساعات</th>
                    <th className="p-3">رصيد سنوي</th>
                    <th className="p-3">ملاحظات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployeesForAtt.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-slate-400">لا يوجد موظفون</td></tr>
                  ) : (
                    filteredEmployeesForAtt.map((emp) => {
                      const row = attRows[String(emp.id)] || { status: "", checkIn: attDefaultIn, checkOut: attDefaultOut, notes: "" };
                      const dailyHours = parseFloat(emp.dailyHours || String(defaultDailyHoursSetting) || "9") || defaultDailyHoursSetting;
                      let worked = 0, regular = 0, ot = 0;
                      if (row.status === "present" && row.checkIn && row.checkOut) {
                        const [ih, im] = row.checkIn.split(":").map(Number);
                        const [oh, om] = row.checkOut.split(":").map(Number);
                        if ([ih, im, oh, om].every(Number.isFinite)) {
                          let diff = oh * 60 + om - (ih * 60 + im);
                          if (diff < 0) diff += 24 * 60;
                          worked = Math.round((diff / 60) * 100) / 100;
                          regular = Math.min(worked, dailyHours);
                          ot = Math.max(0, Math.round((worked - dailyHours) * 100) / 100);
                        }
                      }
                      return (
                        <tr key={emp.id} className="hover:bg-slate-50/80">
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{emp.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{emp.code} • {emp.jobTitle}</div>
                          </td>
                          <td className="p-3 min-w-[150px]">
                            <select value={row.status} onChange={(e) => updateAttRow(emp.id, { status: e.target.value })} className="w-full p-2 rounded-lg border border-slate-300 font-bold outline-none">
                              <option value="">— غير مسجل —</option>
                              <option value="present">حضور</option>
                              <option value="absent">غياب</option>
                              <option value="annual_leave">إجازة سنوية</option>
                              <option value="other_leave">إجازة أخرى</option>
                              <option value="holiday">إجازة رسمية</option>
                            </select>
                          </td>
                          <td className="p-3 min-w-[120px]">
                            <input type="time" disabled={row.status !== "present"} value={row.checkIn} onChange={(e) => updateAttRow(emp.id, { checkIn: e.target.value })} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none disabled:bg-slate-100" />
                          </td>
                          <td className="p-3 min-w-[120px]">
                            <input type="time" disabled={row.status !== "present"} value={row.checkOut} onChange={(e) => updateAttRow(emp.id, { checkOut: e.target.value })} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none disabled:bg-slate-100" />
                          </td>
                          <td className="p-3 font-mono">
                            {row.status === "present" ? <span className="font-bold text-blue-700">{worked.toFixed(2)}</span> : <span className="text-slate-300">—</span>}
                            {row.status === "present" && <div className="text-[10px] text-slate-500">عادي {regular.toFixed(1)} / إضافي {ot.toFixed(1)}</div>}
                          </td>
                          <td className="p-3">
                            <span className="font-black text-indigo-700">{emp.annualLeaveBalance ?? 22}</span>
                            <span className="text-slate-400"> / {emp.annualLeaveEntitlement ?? 22}</span>
                          </td>
                          <td className="p-3 min-w-[160px]">
                            <input value={row.notes} onChange={(e) => updateAttRow(emp.id, { notes: e.target.value })} placeholder="ملاحظة..." className="w-full p-2 rounded-lg border border-slate-300 outline-none" />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">سجل الشهر المحفوظ</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">من هنا يتكون ملخص الشهر ويتحسب الراتب عند إعداد المسير</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input type="month" value={attMonth} onChange={(e) => setAttMonth(e.target.value)} className="p-2 rounded-xl border border-slate-300 font-mono text-xs outline-none" />
                <select
                  value={monthLogEmpFilter}
                  onChange={(e) => setMonthLogEmpFilter(e.target.value)}
                  className="p-2 rounded-xl border border-slate-300 text-xs font-bold outline-none max-w-[180px]"
                >
                  <option value="">كل الموظفين ({monthDays.length} يوم)</option>
                  {monthEmpOptions.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({monthDays.filter((d) => String(d.employeeId) === String(e.id)).length} يوم)
                    </option>
                  ))}
                </select>
                <PrintButton
                  tone="dark"
                  size="xs"
                  label={monthLogPrintLabel}
                  options={{
                    title: monthLogEmpFilter
                      ? `كشف حضور وانصراف — ${employees.find((e) => String(e.id) === String(monthLogEmpFilter))?.name || ""}`
                      : `كشف حضور وانصراف — كل الموظفين — ${attMonth}`,
                    orientation: "landscape",
                    meta: [
                      { label: "الشهر", value: attMonth },
                      { label: "عدد الأيام", value: String(filteredMonthDays.length) },
                    ],
                    columns: [
                      { header: "الموظف", render: (r) => r.employeeName },
                      { header: "التاريخ", align: "center", render: (r) => r.workDate },
                      { header: "حضور", align: "center", render: (r) => r.checkIn },
                      { header: "انصراف", align: "center", render: (r) => r.checkOut },
                      { header: "ساعات", align: "center", render: (r) => r.worked },
                      { header: "عادي", align: "center", render: (r) => r.regular },
                      { header: "إضافي", align: "center", render: (r) => r.overtime },
                      { header: "نقص", align: "center", render: (r) => r.short },
                      { header: "الحالة", align: "center", render: (r) => r.statusLabel },
                    ],
                    rows: printMonthLogRows(),
                    summary: [
                      { label: "إجمالي الساعات", value: num(filteredMonthDays.reduce((a: number, d: any) => a + parseFloat(d.workedHours || "0"), 0), 2) },
                      { label: "إجمالي الإضافي", value: num(filteredMonthDays.reduce((a: number, d: any) => a + parseFloat(d.overtimeHours || "0"), 0), 2), tone: "credit" },
                      { label: "إجمالي النقص", value: num(filteredMonthDays.reduce((a: number, d: any) => a + dayShortHours(d), 0), 2), tone: "debit" },
                    ],
                  }}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="p-3">الموظف</th>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">حضور</th>
                    <th className="p-3">انصراف</th>
                    <th className="p-3 text-blue-700">ساعات</th>
                    <th className="p-3">عادي</th>
                    <th className="p-3 text-emerald-700">إضافي</th>
                    <th className="p-3 text-orange-600">نقص</th>
                    <th className="p-3">الحالة</th>
                    <th className="p-3 text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMonthDays.length === 0 ? (
                    <tr><td colSpan={10} className="p-8 text-center text-slate-400">لا توجد أيام مسجلة في هذا الشهر</td></tr>
                  ) : (
                    filteredMonthDays.map((day) => {
                      const short = dayShortHours(day);
                      return (
                        <tr key={day.id} className="hover:bg-slate-50/80">
                          <td className="p-3 font-bold text-slate-900">{day.employeeName}</td>
                          <td className="p-3 font-mono">{day.workDate}</td>
                          <td className="p-3 font-mono font-bold text-emerald-700">{day.checkIn || "—"}</td>
                          <td className="p-3 font-mono font-bold text-rose-700">{day.checkOut || "—"}</td>
                          <td className="p-3 font-black text-blue-700">{parseFloat(day.workedHours || "0").toFixed(2)}</td>
                          <td className="p-3 font-bold">{parseFloat(day.regularHours || "0").toFixed(2)}</td>
                          <td className="p-3 font-bold text-emerald-700">{parseFloat(day.overtimeHours || "0").toFixed(2)}</td>
                          <td className={`p-3 font-bold ${short > 0 ? "text-orange-600" : "text-slate-300"}`}>{short > 0 ? short.toFixed(2) : "—"}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {day.status === "present" ? "حضور" : day.status === "absent" ? "غياب" : day.status === "annual_leave" ? "سنوية" : day.status === "other_leave" ? "أخرى" : "رسمية"}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleDeleteAttendanceDay(day)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Add Employee */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">إضافة موظف جديد</h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">اسم الموظف ثلاثي *</label>
                <input
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="محمد أحمد إبراهيم"
                  className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">المسمى الوظيفي *</label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="محاسب أول"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">القسم</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="المالية"
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">الراتب الأساسي ({currencySymbol}) *</label>
                  <input
                    type="number"
                    required
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 items-end bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">مبلغ البدل اليومي ({currencySymbol})</label>
                    <input
                      type="number"
                      step="0.01"
                      value={allowanceRate}
                      onChange={(e) => setAllowanceRate(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">عدد الأيام</label>
                    <input
                      type="number"
                      value={allowanceDays}
                      onChange={(e) => setAllowanceDays(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">إجمالي البدل</label>
                    <div className="w-full p-2.5 rounded-xl bg-indigo-100 text-indigo-800 font-mono font-black text-center">
                      {fmt(allowancesTotal)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-3 space-y-2">
                <p className="font-extrabold text-slate-800 text-[11px]">إعدادات الحضور والإجازات</p>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">ساعات/يوم</label>
                    <input type="number" step="0.5" value={dailyHours} onChange={(e) => setDailyHours(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">أيام/شهر</label>
                    <input type="number" value={workDaysPerMonth} onChange={(e) => setWorkDaysPerMonth(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">معامل إضافي</label>
                    <input type="number" step="0.1" value={overtimeMultiplier} onChange={(e) => setOvertimeMultiplier(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">إجازة سنوية</label>
                    <input type="number" value={annualLeaveEntitlement} onChange={(e) => setAnnualLeaveEntitlement(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  أجر اليوم = الأساسي ÷ {workDaysPerMonth || 30} • أجر الساعة = أجر اليوم ÷ {dailyHours || 9}
                </p>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  حفظ الموظف
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Advance */}
      {showAddAdvModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">صرف سلفة للموظف</h3>
              <button onClick={() => setShowAddAdvModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {advError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {advError}
              </div>
            )}

            <form onSubmit={handleCreateAdvance} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">الموظف المستفيد *</label>
                <select
                  value={advEmpId}
                  onChange={(e) => setAdvEmpId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.jobTitle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الصرف من خزينة *</label>
                <select
                  value={advTreasuryId}
                  onChange={(e) => setAdvTreasuryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {treasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (المتاح: {fmt(parseFloat(t.balance))} {currencySymbol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">مبلغ السلفة ({currencySymbol}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={advAmount}
                    onChange={(e) => setAdvAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-amber-700 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">عدد الأقساط *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={advInstallments}
                    onChange={(e) => setAdvInstallments(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">بداية الخصم (شهر) *</label>
                  <input
                    type="month"
                    required
                    value={advStartMonth}
                    onChange={(e) => setAdvStartMonth(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الصرف *</label>
                  <input
                    type="date"
                    required
                    value={advDate}
                    onChange={(e) => setAdvDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
                  />
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-900 font-bold">
                قيمة القسط التقريبية:{" "}
                {num(
                  (parseFloat(advAmount) || 0) / Math.max(1, parseInt(advInstallments || "1", 10) || 1)
                )}{" "}
                {currencySymbol} × {Math.max(1, parseInt(advInstallments || "1", 10) || 1)} قسط
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  تأكيد صرف السلفة بالأقساط
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddAdvModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custody create modal */}
      {showCustodyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">صرف عهدة جديدة</h3>
              <button onClick={() => setShowCustodyModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {cstError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">{cstError}</div>}
            <form onSubmit={handleCreateCustody} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">الموظف *</label>
                <select value={cstEmpId} onChange={(e) => setCstEmpId(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">من خزينة *</label>
                <select value={cstTreasuryId} onChange={(e) => setCstTreasuryId(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                  {treasuries.map((t) => <option key={t.id} value={t.id}>{t.name} (المتاح: {fmt(parseFloat(t.balance))})</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">بيان العهدة *</label>
                <input required value={cstTitle} onChange={(e) => setCstTitle(e.target.value)} placeholder="عهدة مشتريات / مصروفات نثرية..." className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">المبلغ *</label>
                  <input required type="number" step="0.01" value={cstAmount} onChange={(e) => setCstAmount(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold outline-none" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الصرف *</label>
                  <input required type="date" value={cstDate} onChange={(e) => setCstDate(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">تاريخ الاستحقاق/التصفية</label>
                <input type="date" value={cstDueDate} onChange={(e) => setCstDueDate(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
              </div>
              <div className="pt-2 flex gap-2">
                <button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 rounded-xl">صرف العهدة</button>
                <button type="button" onClick={() => setShowCustodyModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custody settle modal */}
      {showSettleModal && selectedCustody && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">تصفية عهدة</h3>
                <p className="text-[11px] text-slate-500">{selectedCustody.custodyNumber} — متبقي {fmt(parseFloat(selectedCustody.remainingAmount || "0"))} {currencySymbol}</p>
              </div>
              <button onClick={() => setShowSettleModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {settleError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">{settleError}</div>}
            <form onSubmit={handleSettleCustody} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">نوع التصفية *</label>
                <select value={settleType} onChange={(e) => setSettleType(e.target.value as any)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                  <option value="expense">مصروف من العهدة</option>
                  <option value="return_cash">استرداد نقدي للخزينة</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">المبلغ *</label>
                <input required type="number" step="0.01" value={settleAmount} onChange={(e) => setSettleAmount(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold outline-none" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">البيان *</label>
                <input required value={settleDesc} onChange={(e) => setSettleDesc(e.target.value)} placeholder="فاتورة مشتريات / مصروف نثريات / رد باقي العهدة..." className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
              </div>
              {settleType === "return_cash" && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">خزينة الاسترداد</label>
                  <select value={settleTreasuryId} onChange={(e) => setSettleTreasuryId(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                    {treasuries.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              )}
              <div className="pt-2 flex gap-2">
                <button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 rounded-xl">تأكيد التصفية</button>
                <button type="button" onClick={() => setShowSettleModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Create Payroll Slip */}
      {showCreatePayrollModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto overscroll-contain">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative my-auto flex flex-col max-h-[92vh] min-h-0">
            {/* Sticky header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 shrink-0 bg-white rounded-t-2xl">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base leading-tight">إعداد مسير راتب موظف</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">السلفة والإضافيات تُحضَر تلقائياً من سجلات الموظف</p>
              </div>
              <button
                onClick={() => setShowCreatePayrollModal(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Smooth scrollable body */}
            <div className="overflow-y-auto overscroll-contain scroll-smooth px-5 py-4 min-h-0">
              <form id="payroll-form" onSubmit={handleCreatePayrollSlip} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">اختر الموظف *</label>
                <select
                  value={payEmpId}
                  onChange={(e) => onSelectEmpForPayroll(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} - الراتب: {fmt(parseFloat(e.baseSalary))}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الشهر / الفترة *</label>
                <input
                  type="month"
                  required
                  value={payPeriod}
                  onChange={(e) => setPayPeriod(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الراتب الأساسي</label>
                <input
                  type="number"
                  value={payBase}
                  onChange={(e) => setPayBase(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 items-end bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">مبلغ البدل اليومي</label>
                  <input
                    type="number"
                    step="0.01"
                    value={payAllowRate}
                    onChange={(e) => setPayAllowRate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">عدد الأيام</label>
                  <input
                    type="number"
                    value={payAllowDays}
                    onChange={(e) => setPayAllowDays(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">إجمالي البدل</label>
                  <div className="w-full p-2.5 rounded-xl bg-indigo-100 text-indigo-800 font-mono font-black text-center">
                    {(parseFloat(payAllow) || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                <p className="font-extrabold text-slate-800 text-[11px]">الإضافيات والإجازات (تُحضَّر من سجل الحضور تلقائياً)</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">ساعات إضافية</label>
                    <input type="number" step="0.5" value={payOvertimeHours} onChange={(e) => setPayOvertimeHours(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono text-emerald-700 outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">إجازة سنوية (يوم)</label>
                    <input type="number" value={payAnnualLeave} onChange={(e) => setPayAnnualLeave(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">إجازات أخرى (يوم)</label>
                    <input type="number" step="0.5" value={payOtherLeave} onChange={(e) => setPayOtherLeave(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">غياب بدون عذر (يوم بيوم)</label>
                    <input type="number" step="0.5" value={payAbsence} onChange={(e) => setPayAbsence(e.target.value)} className="w-full p-2 rounded-lg border border-slate-300 font-mono outline-none" />
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 font-bold leading-5">
                  الأساسي ثابت • الإجازات المدفوعة (رسمي/سنوي من الرصيد) لا تزود ولا تخصم • بعد نفاد السنوي يُخصم يوم بيوم • الساعات الناقصة تخصم ساعة بساعة • الإضافي يزاد ساعة بساعة
                </div>
                {payrollPreview && (
                  <div className="bg-white border border-slate-200 rounded-lg p-2 text-[11px] space-y-0.5">
                    <div className="flex justify-between"><span>أجر اليوم / الساعة</span><span className="font-mono font-bold">{payrollPreview.dailyRate.toFixed(2)} / {payrollPreview.hourlyRate.toFixed(2)}</span></div>
                    <div className="flex justify-between text-slate-700"><span>الراتب الأساسي</span><span className="font-mono font-bold">{payrollPreview.attendancePay.toFixed(2)}</span></div>
                    <div className="flex justify-between text-blue-700"><span>ساعات (عادي / إضافي / ناقص)</span><span className="font-mono font-bold">{payrollPreview.regularHours.toFixed(2)} / {payrollPreview.overtimeHours.toFixed(2)} / {payrollPreview.shortHours.toFixed(2)}</span></div>
                    <div className="flex justify-between text-emerald-700"><span>قيمة الإضافيات</span><span className="font-mono font-bold">+{payrollPreview.overtimeAmount.toFixed(2)}</span></div>
                    <div className="flex justify-between text-rose-700"><span>خصم الساعات الناقصة</span><span className="font-mono font-bold">-{payrollPreview.shortHoursDeduction.toFixed(2)}</span></div>
                    <div className="flex justify-between text-rose-700"><span>خصم الأيام (غياب/أخرى/سنوي زائد)</span><span className="font-mono font-bold">-{payrollPreview.leaveDeduction.toFixed(2)}</span></div>
                    {payrollPreview.annualLeaveExcessDays > 0 && (
                      <div className="text-rose-700 font-bold">تنبيه: {payrollPreview.annualLeaveExcessDays} يوم سنوي زائد احتُسب غياب</div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">مكافآت وحوافز (+)</label>
                  <input
                    type="number"
                    value={payBonus}
                    onChange={(e) => setPayBonus(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-emerald-700 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">خصم سلفة (-)</label>
                  <input
                    type="number"
                    value={payAdvDed}
                    onChange={(e) => setPayAdvDed(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-rose-700 outline-none"
                  />
                </div>
              </div>

              {/* رصيد سلف الموظف وخصمها التلقائي */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-amber-900">سلف الموظف / القسط المستحق</span>
                  <span className="font-black text-amber-800 font-mono text-left">
                    متبقي {num(payrollOutstanding)} | قسط {num(payrollDueInstallment)} {currencySymbol}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={payrollDueInstallment <= 0}
                    onClick={() => setPayAdvDed(payrollDueInstallment.toFixed(2))}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold py-1.5 rounded-lg text-[11px] transition"
                  >
                    خصم القسط المستحق
                  </button>
                  <button
                    type="button"
                    disabled={payrollOutstanding <= 0}
                    onClick={() => setPayAdvDed(payrollOutstanding.toFixed(2))}
                    className="flex-1 bg-white hover:bg-amber-100 disabled:opacity-40 text-amber-800 border border-amber-300 font-bold py-1.5 rounded-lg text-[11px] transition"
                  >
                    خصم كامل المتبقي
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayAdvDed("0")}
                    className="px-3 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-bold py-1.5 rounded-lg text-[11px] transition"
                  >
                    بدون
                  </button>
                </div>
                {payrollOutstanding > 0 && (
                  <p className="text-[11px] text-amber-800">
                    المتبقي من السلفة بعد هذا الخصم:{" "}
                    <b className="font-mono">
                      {num(Math.max(0, payrollOutstanding - (parseFloat(payAdvDed) || 0)))} {currencySymbol}
                    </b>
                    {parseFloat(payAdvDed || "0") > payrollOutstanding && (
                      <span className="text-rose-700 font-bold"> — تحذير: الخصم أكبر من رصيد السلفة</span>
                    )}
                  </p>
                )}
                {payrollOutstanding <= 0 && (
                  <p className="text-[11px] text-slate-500">لا توجد سلف قائمة على هذا الموظف</p>
                )}
              </div>

              <div className="bg-slate-900 text-white p-3 rounded-xl space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>إجمالي الإضافات (أساسي + بدل + إضافيات + مكافآت)</span>
                  <span className="font-mono">{payrollPreview ? fmt(payrollPreview.totalAdditions) : 0} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-[11px] text-rose-300">
                  <span>إجمالي الخصومات (إجازات + جزاءات + سلفة)</span>
                  <span className="font-mono">{payrollPreview ? fmt(payrollPreview.totalDeductions) : 0} {currencySymbol}</span>
                </div>
                <div className="flex justify-between items-center font-bold border-t border-slate-700 pt-1.5">
                  <span>صافي الراتب المستحق:</span>
                  <span className="text-emerald-400 font-mono text-sm">
                    {payrollPreview ? fmt(payrollPreview.netSalary) : 0} {currencySymbol}
                  </span>
                </div>
              </div>

              </form>
            </div>

            {/* Sticky footer with live net salary */}
            <div className="border-t border-slate-200 bg-slate-50 rounded-b-2xl px-5 py-3 shrink-0 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600">صافي الراتب</span>
                <span className="font-black text-emerald-700 font-mono text-sm">
                  {payrollPreview ? `${fmt(payrollPreview.netSalary)} ${currencySymbol}` : `0 ${currencySymbol}`}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  form="payroll-form"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  اعتماد المسيرة
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreatePayrollModal(false)}
                  className="px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Pay Payroll */}
      {showPayModal && selectedPayroll && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 text-base">
                صرف راتب الموظف: {selectedPayroll.employeeName}
              </h3>
              <button onClick={() => setShowPayModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {payError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold">
                {payError}
              </div>
            )}

            <form onSubmit={handlePayPayrollSlip} className="space-y-3 text-xs">
              <div className="p-3 bg-indigo-50 text-indigo-900 rounded-xl font-bold flex justify-between">
                <span>الصافي المطلوب صرفه:</span>
                <span className="font-mono text-sm">
                  {fmt(parseFloat(selectedPayroll.netSalary))} {currencySymbol}
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الصرف من خزينة *</label>
                <select
                  value={payTreasuryId}
                  onChange={(e) => setPayTreasuryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
                >
                  {treasuries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (المتاح: {fmt(parseFloat(t.balance))} {currencySymbol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition"
                >
                  تأكيد صرف الراتب بالخزينة
                </button>
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
