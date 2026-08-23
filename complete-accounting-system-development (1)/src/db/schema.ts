import { pgTable, text, timestamp, numeric, integer, boolean, varchar, date, jsonb } from "drizzle-orm/pg-core";

// 1. System Settings
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  companyName: varchar("company_name", { length: 255 }).default("شركة النماء للتجارة والخدمات"),
  companyAddress: text("company_address").default("القاهرة - جمهورية مصر العربية"),
  companyPhone: varchar("company_phone", { length: 50 }).default("01000000000"),
  companyEmail: varchar("company_email", { length: 100 }).default("info@alnamaa.com"),
  taxNumber: varchar("tax_number", { length: 100 }).default("123-456-789"),
  commercialRegister: varchar("commercial_register", { length: 100 }).default("987654"),
  currencySymbol: varchar("currency_symbol", { length: 20 }).default("ج.م"),
  appName: varchar("app_name", { length: 150 }).default("المُحاسِب الذكي"), // اسم البرنامج الظاهر
  appTagline: varchar("app_tagline", { length: 200 }).default("البرنامج المالي المتكامل"), // الوصف تحت الاسم
  defaultVatRate: numeric("default_vat_rate", { precision: 5, scale: 2 }).default("14.00"),
  defaultDailyHours: numeric("default_daily_hours", { precision: 5, scale: 2 }).default("9.00"), // ساعات العمل الافتراضية
  defaultWorkDaysPerMonth: integer("default_work_days_per_month").default(30), // أيام العمل الافتراضية
  defaultOvertimeMultiplier: numeric("default_overtime_multiplier", { precision: 5, scale: 2 }).default("1.50"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 2. Treasuries and Bank Accounts
export const treasuries = pgTable("treasuries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull().default("cash"), // 'cash' | 'bank'
  accountNumber: varchar("account_number", { length: 100 }), // Bank IBAN or account no
  bankName: varchar("bank_name", { length: 255 }),
  balance: numeric("balance", { precision: 15, scale: 2 }).notNull().default("0.00"),
  isDefault: boolean("is_default").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 3. Customers
export const customers = pgTable("customers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 100 }),
  address: text("address"),
  taxNumber: varchar("tax_number", { length: 100 }),
  creditLimit: numeric("credit_limit", { precision: 15, scale: 2 }).default("0.00"),
  balance: numeric("balance", { precision: 15, scale: 2 }).notNull().default("0.00"), // Positive = Customer owes us
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 4. Suppliers
export const suppliers = pgTable("suppliers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 100 }),
  address: text("address"),
  taxNumber: varchar("tax_number", { length: 100 }),
  balance: numeric("balance", { precision: 15, scale: 2 }).notNull().default("0.00"), // Positive = We owe supplier
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 5. Sales Invoices
export const invoices = pgTable("invoices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceNumber: varchar("invoice_number", { length: 50 }).notNull().unique(),
  customerId: integer("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").references(() => treasuries.id),
  type: varchar("type", { length: 20 }).notNull().default("sale"), // 'sale' | 'return'
  issueDate: date("issue_date").notNull(),
  dueDate: date("due_date"),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0.00"),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("14.00"),
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  discountAmount: numeric("discount_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  paidAmount: numeric("paid_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  status: varchar("status", { length: 20 }).notNull().default("unpaid"), // 'paid' | 'partial' | 'unpaid' | 'overdue'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 6. Invoice Line Items
export const invoiceItems = pgTable("invoice_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceId: integer("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
  itemDescription: text("item_description").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1.00"),
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull().default("0.00"),
  total: numeric("total", { precision: 15, scale: 2 }).notNull().default("0.00"),
});

// 7. Purchase Bills (المشتريات)
export const purchaseBills = pgTable("purchase_bills", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  billNumber: varchar("bill_number", { length: 50 }).notNull().unique(),
  supplierId: integer("supplier_id").notNull().references(() => suppliers.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").references(() => treasuries.id),
  type: varchar("type", { length: 20 }).notNull().default("purchase"), // 'purchase' | 'return'
  issueDate: date("issue_date").notNull(),
  dueDate: date("due_date"),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0.00"),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("14.00"),
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  discountAmount: numeric("discount_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  paidAmount: numeric("paid_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  status: varchar("status", { length: 20 }).notNull().default("unpaid"), // 'paid' | 'partial' | 'unpaid' | 'overdue'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 8. Purchase Bill Line Items
export const purchaseBillItems = pgTable("purchase_bill_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  billId: integer("bill_id").notNull().references(() => purchaseBills.id, { onDelete: "cascade" }),
  itemDescription: text("item_description").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1.00"),
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull().default("0.00"),
  total: numeric("total", { precision: 15, scale: 2 }).notNull().default("0.00"),
});

// 9. Expense Categories (تصنيفات المصاريف)
export const expenseCategories = pgTable("expense_categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull().default("operating"), // 'operating' (تشغيلية) | 'direct' (تكاليف مباشرة) | 'admin' (إدارية) | 'marketing' (تسويق)
  monthlyBudget: numeric("monthly_budget", { precision: 15, scale: 2 }).default("0.00"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 10. Expenses (المصاريف والتكاليف)
export const expenses = pgTable("expenses", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  expenseNumber: varchar("expense_number", { length: 50 }).notNull().unique(),
  categoryId: integer("category_id").notNull().references(() => expenseCategories.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").notNull().references(() => treasuries.id),
  title: text("title").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  date: date("date").notNull(),
  paidTo: varchar("paid_to", { length: 255 }),
  paymentMethod: varchar("payment_method", { length: 50 }).default("cash"), // 'cash' | 'bank_transfer' | 'check'
  receiptRef: varchar("receipt_ref", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 11. Employees (الموظفين)
export const employees = pgTable("employees", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  jobTitle: varchar("job_title", { length: 255 }).notNull(),
  department: varchar("department", { length: 255 }).default("عام"),
  phone: varchar("phone", { length: 50 }),
  nationalId: varchar("national_id", { length: 100 }),
  baseSalary: numeric("base_salary", { precision: 15, scale: 2 }).notNull().default("0.00"),
  allowanceRate: numeric("allowance_rate", { precision: 15, scale: 2 }).notNull().default("0.00"), // مبلغ البدل اليومي
  allowanceDays: integer("allowance_days").notNull().default(0), // عدد أيام البدل
  allowances: numeric("allowances", { precision: 15, scale: 2 }).notNull().default("0.00"), // الإجمالي = المبلغ × الأيام
  // إعدادات الحضور والأجور
  dailyHours: numeric("daily_hours", { precision: 5, scale: 2 }).notNull().default("9.00"), // ساعات العمل باليوم
  workDaysPerMonth: integer("work_days_per_month").notNull().default(30), // أيام العمل بالشهر
  overtimeMultiplier: numeric("overtime_multiplier", { precision: 5, scale: 2 }).notNull().default("1.50"), // معامل الساعة الإضافية
  annualLeaveEntitlement: integer("annual_leave_entitlement").notNull().default(22), // رصيد الإجازة السنوية
  annualLeaveBalance: integer("annual_leave_balance").notNull().default(22), // المتبقي من الإجازة السنوية
  joiningDate: date("joining_date"),
  status: varchar("status", { length: 20 }).notNull().default("active"), // 'active' | 'inactive' | 'on_leave'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 11-b. Daily Attendance (حضور وانصراف يومي بالساعة)
export const attendanceDays = pgTable("attendance_days", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  workDate: date("work_date").notNull(), // يوم الحضور
  checkIn: varchar("check_in", { length: 5 }), // HH:MM
  checkOut: varchar("check_out", { length: 5 }), // HH:MM
  workedHours: numeric("worked_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  regularHours: numeric("regular_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  overtimeHours: numeric("overtime_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  status: varchar("status", { length: 30 }).notNull().default("present"), // present | absent | annual_leave | other_leave | holiday
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 11-c. Monthly Leave Summary (ملخص إجازات/غياب شهري - اختياري بجانب الحضور اليومي)
export const attendanceRecords = pgTable("attendance_records", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  recordNumber: varchar("record_number", { length: 50 }).notNull().unique(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  monthPeriod: varchar("month_period", { length: 10 }).notNull(), // "2025-06"
  overtimeHours: numeric("overtime_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  regularHours: numeric("regular_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  workedHours: numeric("worked_hours", { precision: 8, scale: 2 }).notNull().default("0.00"),
  shortHours: numeric("short_hours", { precision: 8, scale: 2 }).notNull().default("0.00"), // ساعات ناقصة
  presentDays: integer("present_days").notNull().default(0),
  holidayDays: integer("holiday_days").notNull().default(0), // إجازة رسمية مدفوعة (محايدة)
  annualLeaveDays: integer("annual_leave_days").notNull().default(0),
  otherLeaveDays: numeric("other_leave_days", { precision: 5, scale: 2 }).notNull().default("0.00"),
  otherLeaveRatio: numeric("other_leave_ratio", { precision: 5, scale: 2 }).notNull().default("1.00"), // ثابت يوم بيوم
  absenceDays: numeric("absence_days", { precision: 5, scale: 2 }).notNull().default("0.00"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 12. Employee Advances / Loans (السُلف والقروض بالأقساط)
export const employeeAdvances = pgTable("employee_advances", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  advanceNumber: varchar("advance_number", { length: 50 }).notNull().unique(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").notNull().references(() => treasuries.id),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  repaidAmount: numeric("repaid_amount", { precision: 15, scale: 2 }).default("0.00"),
  installmentCount: integer("installment_count").notNull().default(1),
  installmentAmount: numeric("installment_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  startMonth: varchar("start_month", { length: 10 }), // YYYY-MM
  date: date("date").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("active"), // 'active' | 'fully_paid'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 12-b. Advance Installments (أقساط السلف)
export const advanceInstallments = pgTable("advance_installments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  advanceId: integer("advance_id").notNull().references(() => employeeAdvances.id, { onDelete: "cascade" }),
  installmentNo: integer("installment_no").notNull(),
  dueMonth: varchar("due_month", { length: 10 }).notNull(), // YYYY-MM
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending | partial | paid
  paidDate: date("paid_date"),
  payrollId: integer("payroll_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 12-c. Employee Custodies / Petty Cash Trusts (العُهد)
export const employeeCustodies = pgTable("employee_custodies", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  custodyNumber: varchar("custody_number", { length: 50 }).notNull().unique(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").notNull().references(() => treasuries.id),
  title: varchar("title", { length: 255 }).notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  settledAmount: numeric("settled_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  remainingAmount: numeric("remaining_amount", { precision: 15, scale: 2 }).notNull().default("0.00"),
  date: date("date").notNull(),
  dueDate: date("due_date"),
  status: varchar("status", { length: 20 }).notNull().default("open"), // open | partial | closed
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 12-d. Custody Settlements (تصفية / صرف من العهدة)
export const custodySettlements = pgTable("custody_settlements", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  custodyId: integer("custody_id").notNull().references(() => employeeCustodies.id, { onDelete: "cascade" }),
  settlementNumber: varchar("settlement_number", { length: 50 }).notNull().unique(),
  date: date("date").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  type: varchar("type", { length: 30 }).notNull().default("expense"), // expense | return_cash
  description: text("description").notNull(),
  treasuryId: integer("treasury_id").references(() => treasuries.id), // used when return_cash
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 13. Payrolls (مسير الرواتب)
export const payrolls = pgTable("payrolls", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  payrollNumber: varchar("payroll_number", { length: 50 }).notNull().unique(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  treasuryId: integer("treasury_id").references(() => treasuries.id),
  monthPeriod: varchar("month_period", { length: 10 }).notNull(), // e.g. "2025-05"
  baseSalary: numeric("base_salary", { precision: 15, scale: 2 }).notNull(),
  allowanceRate: numeric("allowance_rate", { precision: 15, scale: 2 }).default("0.00"), // مبلغ البدل اليومي
  allowanceDays: integer("allowance_days").default(0), // عدد أيام البدل
  allowances: numeric("allowances", { precision: 15, scale: 2 }).default("0.00"), // إجمالي البدل
  bonuses: numeric("bonuses", { precision: 15, scale: 2 }).default("0.00"),
  // الإضافيات والإجازات
  dailyRate: numeric("daily_rate", { precision: 15, scale: 2 }).default("0.00"), // أجر اليوم
  hourlyRate: numeric("hourly_rate", { precision: 15, scale: 2 }).default("0.00"), // أجر الساعة
  regularHours: numeric("regular_hours", { precision: 8, scale: 2 }).default("0.00"), // ساعات حضور عادية
  workedHours: numeric("worked_hours", { precision: 8, scale: 2 }).default("0.00"), // إجمالي ساعات العمل
  shortHours: numeric("short_hours", { precision: 8, scale: 2 }).default("0.00"), // ساعات ناقصة
  shortHoursDeduction: numeric("short_hours_deduction", { precision: 15, scale: 2 }).default("0.00"),
  attendancePay: numeric("attendance_pay", { precision: 15, scale: 2 }).default("0.00"), // = الأساسي
  overtimeHours: numeric("overtime_hours", { precision: 8, scale: 2 }).default("0.00"), // ساعات إضافية
  overtimeAmount: numeric("overtime_amount", { precision: 15, scale: 2 }).default("0.00"), // قيمة الإضافيات
  annualLeaveDays: integer("annual_leave_days").default(0), // أيام إجازة سنوية
  otherLeaveDays: numeric("other_leave_days", { precision: 5, scale: 2 }).default("0.00"), // أيام إجازات أخرى
  otherLeaveRatio: numeric("other_leave_ratio", { precision: 5, scale: 2 }).default("1.00"), // معامل الخصم
  leaveDeduction: numeric("leave_deduction", { precision: 15, scale: 2 }).default("0.00"), // إجمالي خصم الإجازات
  deductions: numeric("deductions", { precision: 15, scale: 2 }).default("0.00"),
  advanceDeduction: numeric("advance_deduction", { precision: 15, scale: 2 }).default("0.00"),
  netSalary: numeric("net_salary", { precision: 15, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("draft"), // 'draft' | 'paid'
  paidDate: date("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 14. Treasury Transactions / Movement Log (حركات الخزينة والبنوك)
export const treasuryTransactions = pgTable("treasury_transactions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  txNumber: varchar("tx_number", { length: 50 }).notNull().unique(),
  treasuryId: integer("treasury_id").notNull().references(() => treasuries.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 20 }).notNull(), // 'deposit' (إيداع/قبض) | 'withdrawal' (صرف) | 'transfer_in' | 'transfer_out'
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  date: date("date").notNull(),
  category: varchar("category", { length: 50 }).notNull(), // 'customer_payment' | 'supplier_payment' | 'expense' | 'payroll' | 'advance' | 'transfer' | 'manual'
  referenceType: varchar("reference_type", { length: 50 }), // 'invoice' | 'bill' | 'expense' | 'payroll' | 'advance' | 'transfer'
  referenceId: integer("reference_id"),
  description: text("description").notNull(),
  balanceAfter: numeric("balance_after", { precision: 15, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 15. Treasury Transfers (التحويلات بين الخزائن والبنوك)
export const treasuryTransfers = pgTable("treasury_transfers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  transferNumber: varchar("transfer_number", { length: 50 }).notNull().unique(),
  fromTreasuryId: integer("from_treasury_id").notNull().references(() => treasuries.id),
  toTreasuryId: integer("to_treasury_id").notNull().references(() => treasuries.id),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  date: date("date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 16. Chart of Accounts (دليل الحسابات / أطراف القيود)
export const chartOfAccounts = pgTable("chart_of_accounts", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull().default("asset"), // asset | liability | equity | revenue | expense
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// 17. Journal Entries (قيود اليومية المحاسبية)
export const journalEntries = pgTable("journal_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  entryNumber: varchar("entry_number", { length: 50 }).notNull().unique(),
  date: date("date").notNull(),
  description: text("description").notNull(),
  totalDebit: numeric("total_debit", { precision: 15, scale: 2 }).notNull().default("0.00"),
  totalCredit: numeric("total_credit", { precision: 15, scale: 2 }).notNull().default("0.00"),
  status: varchar("status", { length: 20 }).default("posted"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const journalEntryLines = pgTable("journal_entry_lines", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  entryId: integer("entry_id").notNull().references(() => journalEntries.id, { onDelete: "cascade" }),
  accountCode: varchar("account_code", { length: 50 }).notNull(),
  accountName: varchar("account_name", { length: 255 }).notNull(),
  partySource: varchar("party_source", { length: 50 }), // account | customer | supplier | treasury | expense_category | employee
  partyId: integer("party_id"),
  partyKey: varchar("party_key", { length: 100 }),
  debit: numeric("debit", { precision: 15, scale: 2 }).notNull().default("0.00"),
  credit: numeric("credit", { precision: 15, scale: 2 }).notNull().default("0.00"),
  notes: text("notes"),
});

// 17. Application Users and Sessions
export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  username: varchar("username", { length: 80 }).notNull().unique(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 30 }).notNull().default("user"), // 'admin' | 'user'
  title: varchar("title", { length: 255 }).notNull().default(""), // المسمّى الذي يحدده المدير
  permissions: jsonb("permissions").default("[]").notNull(), // الأقسام المسموح بها
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 18. Inventory Items (أصناف المخزن والأصول الثابتة)
export const inventoryItems = pgTable("inventory_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 80 }).notNull().default("عام"), // إلكترونيات | أثاث | أجهزة | أدوات | مواد استهلاكية ...
  type: varchar("type", { length: 20 }).notNull().default("stock"), // 'stock' (مخزني) | 'asset' (أصل ثابت)
  unit: varchar("unit", { length: 30 }).notNull().default("قطعة"), // قطعة | جهاز | كرتونة | لتر ...
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull().default("0.00"),
  minQuantity: numeric("min_quantity", { precision: 12, scale: 2 }).notNull().default("0.00"),
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull().default("0.00"),
  location: varchar("location", { length: 150 }).default(""), // مكان التخزين
  condition: varchar("condition", { length: 50 }).default("جيد"), // جيد | مستعمل | سيئ | جديد
  lastStocktakeDate: date("last_stocktake_date"), // تاريخ آخر جرد
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 19. Inventory Stocktakes (جرد المخزن)
export const inventoryStocktakes = pgTable("inventory_stocktakes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  takeNumber: varchar("take_number", { length: 50 }).notNull().unique(),
  date: date("date").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("draft"), // draft | done
  totalValue: numeric("total_value", { precision: 15, scale: 2 }).notNull().default("0.00"),
  diffValue: numeric("diff_value", { precision: 15, scale: 2 }).notNull().default("0.00"),
  notes: text("notes"),
  createdBy: varchar("created_by", { length: 100 }).default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

// 20. Stocktake Lines (بنود الجرد)
export const inventoryStocktakeLines = pgTable("inventory_stocktake_lines", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  stocktakeId: integer("stocktake_id").notNull().references(() => inventoryStocktakes.id, { onDelete: "cascade" }),
  itemId: integer("item_id").notNull().references(() => inventoryItems.id, { onDelete: "cascade" }),
  bookQty: numeric("book_qty", { precision: 12, scale: 2 }).notNull().default("0.00"), // الكمية الدفترية
  actualQty: numeric("actual_qty", { precision: 12, scale: 2 }).notNull().default("0.00"), // الكمية الفعلية
  diffQty: numeric("diff_qty", { precision: 12, scale: 2 }).notNull().default("0.00"), // الفرق
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull().default("0.00"),
  diffValue: numeric("diff_value", { precision: 15, scale: 2 }).notNull().default("0.00"),
});
