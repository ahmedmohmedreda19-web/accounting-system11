-- ============================================================
-- المحاسب الذكي — كود SQL كامل لإنشاء قاعدة بيانات النظام
-- متوافق مع Supabase و Neon وأي PostgreSQL 13+
-- آمن لإعادة التنفيذ أكثر من مرة (Idempotent)
--
-- طريقة التنفيذ:
--   Supabase → SQL Editor → New query → الصق الملف كاملاً → Run
-- ============================================================

begin;

-- ============================================================
-- أولاً: الجداول الأساسية (بدون مفاتيح خارجية)
-- ============================================================

-- إعدادات النظام واسم البرنامج
create table if not exists public.settings (
  id integer generated always as identity primary key,
  company_name varchar(255) default 'شركة النماء للتجارة والخدمات',
  company_address text default 'القاهرة - جمهورية مصر العربية',
  company_phone varchar(50) default '01000000000',
  company_email varchar(100) default 'info@alnamaa.com',
  tax_number varchar(100) default '123-456-789',
  commercial_register varchar(100) default '987654',
  currency_symbol varchar(20) default 'ج.م',
  app_name varchar(150) default 'المُحاسِب الذكي',
  app_tagline varchar(200) default 'البرنامج المالي المتكامل',
  default_vat_rate numeric(5,2) default 14.00,
  default_daily_hours numeric(5,2) default 9.00,
  default_work_days_per_month integer default 30,
  default_overtime_multiplier numeric(5,2) default 1.50,
  updated_at timestamp default now()
);

-- المستخدمون والصلاحيات
create table if not exists public.users (
  id integer generated always as identity primary key,
  username varchar(80) not null unique,
  full_name varchar(255) not null default '',
  password_hash text not null default '',
  role varchar(30) not null default 'user',
  title varchar(255) not null default '',
  permissions jsonb not null default '[]',
  is_active boolean not null default true,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- الخزائن والحسابات البنكية
create table if not exists public.treasuries (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  type varchar(50) not null default 'cash',
  account_number varchar(100),
  bank_name varchar(255),
  balance numeric(15,2) not null default 0.00,
  is_default boolean default false,
  notes text,
  created_at timestamp default now()
);

-- العملاء
create table if not exists public.customers (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  phone varchar(50),
  email varchar(100),
  address text,
  tax_number varchar(100),
  credit_limit numeric(15,2) default 0.00,
  balance numeric(15,2) not null default 0.00,
  notes text,
  created_at timestamp default now()
);

-- الموردون
create table if not exists public.suppliers (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  phone varchar(50),
  email varchar(100),
  address text,
  tax_number varchar(100),
  balance numeric(15,2) not null default 0.00,
  notes text,
  created_at timestamp default now()
);

-- الموظفون (ساعات العمل والإجازات)
create table if not exists public.employees (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  job_title varchar(255) not null,
  department varchar(255) default 'عام',
  phone varchar(50),
  national_id varchar(100),
  base_salary numeric(15,2) not null default 0.00,
  allowance_rate numeric(15,2) not null default 0.00,
  allowance_days integer not null default 0,
  allowances numeric(15,2) not null default 0.00,
  daily_hours numeric(5,2) not null default 9.00,
  work_days_per_month integer not null default 30,
  overtime_multiplier numeric(5,2) not null default 1.50,
  annual_leave_entitlement integer not null default 22,
  annual_leave_balance integer not null default 22,
  joining_date date,
  status varchar(20) not null default 'active',
  notes text,
  created_at timestamp default now()
);

-- تصنيفات المصاريف
create table if not exists public.expense_categories (
  id integer generated always as identity primary key,
  name varchar(255) not null,
  type varchar(50) not null default 'operating',
  monthly_budget numeric(15,2) default 0.00,
  description text,
  created_at timestamp default now()
);

-- شجرة / دليل الحسابات
create table if not exists public.chart_of_accounts (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  type varchar(50) not null default 'asset',
  notes text,
  is_active boolean not null default true,
  created_at timestamp default now()
);

-- قيود اليومية
create table if not exists public.journal_entries (
  id integer generated always as identity primary key,
  entry_number varchar(50) not null unique,
  date date not null,
  description text not null,
  total_debit numeric(15,2) not null default 0.00,
  total_credit numeric(15,2) not null default 0.00,
  status varchar(20) default 'posted',
  created_at timestamp default now()
);

-- ملخص الحضور الشهري
create table if not exists public.attendance_records (
  id integer generated always as identity primary key,
  record_number varchar(50) not null unique,
  employee_id integer not null,
  month_period varchar(10) not null,
  overtime_hours numeric(8,2) not null default 0.00,
  regular_hours numeric(8,2) not null default 0.00,
  worked_hours numeric(8,2) not null default 0.00,
  short_hours numeric(8,2) not null default 0.00,
  present_days integer not null default 0,
  holiday_days integer not null default 0,
  annual_leave_days integer not null default 0,
  other_leave_days numeric(5,2) not null default 0.00,
  other_leave_ratio numeric(5,2) not null default 1.00,
  absence_days numeric(5,2) not null default 0.00,
  notes text,
  created_at timestamp default now()
);

-- أصناف المخزن
create table if not exists public.inventory_items (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  category varchar(80) not null default 'عام',
  type varchar(20) not null default 'stock',
  unit varchar(30) not null default 'قطعة',
  quantity numeric(12,2) not null default 0.00,
  min_quantity numeric(12,2) not null default 0.00,
  unit_price numeric(15,2) not null default 0.00,
  location varchar(150) default '',
  condition varchar(50) default 'جيد',
  last_stocktake_date date,
  notes text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- ============================================================
-- ثانياً: الجداول المرتبطة (مفاتيح خارجية)
-- ============================================================

-- جلسات تسجيل الدخول
create table if not exists public.sessions (
  id integer generated always as identity primary key,
  user_id integer not null references public.users(id) on delete cascade,
  token_hash varchar(128) not null unique,
  expires_at timestamp not null,
  created_at timestamp default now()
);

-- فواتير المبيعات
create table if not exists public.invoices (
  id integer generated always as identity primary key,
  invoice_number varchar(50) not null unique,
  customer_id integer not null references public.customers(id) on delete cascade,
  treasury_id integer references public.treasuries(id),
  type varchar(20) not null default 'sale',
  issue_date date not null,
  due_date date,
  subtotal numeric(15,2) not null default 0.00,
  tax_rate numeric(5,2) default 14.00,
  tax_amount numeric(15,2) not null default 0.00,
  discount_amount numeric(15,2) not null default 0.00,
  total_amount numeric(15,2) not null default 0.00,
  paid_amount numeric(15,2) not null default 0.00,
  status varchar(20) not null default 'unpaid',
  notes text,
  created_at timestamp default now()
);

create table if not exists public.invoice_items (
  id integer generated always as identity primary key,
  invoice_id integer not null references public.invoices(id) on delete cascade,
  item_description text not null,
  quantity numeric(10,2) not null default 1.00,
  unit_price numeric(15,2) not null default 0.00,
  total numeric(15,2) not null default 0.00
);

-- فواتير المشتريات
create table if not exists public.purchase_bills (
  id integer generated always as identity primary key,
  bill_number varchar(50) not null unique,
  supplier_id integer not null references public.suppliers(id) on delete cascade,
  treasury_id integer references public.treasuries(id),
  type varchar(20) not null default 'purchase',
  issue_date date not null,
  due_date date,
  subtotal numeric(15,2) not null default 0.00,
  tax_rate numeric(5,2) default 14.00,
  tax_amount numeric(15,2) not null default 0.00,
  discount_amount numeric(15,2) not null default 0.00,
  total_amount numeric(15,2) not null default 0.00,
  paid_amount numeric(15,2) not null default 0.00,
  status varchar(20) not null default 'unpaid',
  notes text,
  created_at timestamp default now()
);

create table if not exists public.purchase_bill_items (
  id integer generated always as identity primary key,
  bill_id integer not null references public.purchase_bills(id) on delete cascade,
  item_description text not null,
  quantity numeric(10,2) not null default 1.00,
  unit_price numeric(15,2) not null default 0.00,
  total numeric(15,2) not null default 0.00
);

-- المصاريف
create table if not exists public.expenses (
  id integer generated always as identity primary key,
  expense_number varchar(50) not null unique,
  category_id integer not null references public.expense_categories(id) on delete cascade,
  treasury_id integer not null references public.treasuries(id),
  title text not null,
  amount numeric(15,2) not null,
  date date not null,
  paid_to varchar(255),
  payment_method varchar(50) default 'cash',
  receipt_ref varchar(100),
  notes text,
  created_at timestamp default now()
);

-- حركات الخزينة
create table if not exists public.treasury_transactions (
  id integer generated always as identity primary key,
  tx_number varchar(50) not null unique,
  treasury_id integer not null references public.treasuries(id) on delete cascade,
  type varchar(20) not null,
  amount numeric(15,2) not null,
  date date not null,
  category varchar(50) not null,
  reference_type varchar(50),
  reference_id integer,
  description text not null,
  balance_after numeric(15,2) not null,
  created_at timestamp default now()
);

-- تحويلات بين الخزائن
create table if not exists public.treasury_transfers (
  id integer generated always as identity primary key,
  transfer_number varchar(50) not null unique,
  from_treasury_id integer not null references public.treasuries(id),
  to_treasury_id integer not null references public.treasuries(id),
  amount numeric(15,2) not null,
  date date not null,
  notes text,
  created_at timestamp default now()
);

-- سلف الموظفين بالأقساط
create table if not exists public.employee_advances (
  id integer generated always as identity primary key,
  advance_number varchar(50) not null unique,
  employee_id integer not null references public.employees(id) on delete cascade,
  treasury_id integer not null references public.treasuries(id),
  amount numeric(15,2) not null,
  repaid_amount numeric(15,2) default 0.00,
  installment_count integer not null default 1,
  installment_amount numeric(15,2) not null default 0.00,
  start_month varchar(10),
  date date not null,
  status varchar(20) not null default 'active',
  notes text,
  created_at timestamp default now()
);

create table if not exists public.advance_installments (
  id integer generated always as identity primary key,
  advance_id integer not null references public.employee_advances(id) on delete cascade,
  installment_no integer not null,
  due_month varchar(10) not null,
  amount numeric(15,2) not null,
  paid_amount numeric(15,2) not null default 0.00,
  status varchar(20) not null default 'pending',
  paid_date date,
  payroll_id integer,
  notes text,
  created_at timestamp default now()
);

-- عهَد الموظفين
create table if not exists public.employee_custodies (
  id integer generated always as identity primary key,
  custody_number varchar(50) not null unique,
  employee_id integer not null references public.employees(id) on delete cascade,
  treasury_id integer not null references public.treasuries(id),
  title varchar(255) not null,
  amount numeric(15,2) not null,
  settled_amount numeric(15,2) not null default 0.00,
  remaining_amount numeric(15,2) not null default 0.00,
  date date not null,
  due_date date,
  status varchar(20) not null default 'open',
  notes text,
  created_at timestamp default now()
);

create table if not exists public.custody_settlements (
  id integer generated always as identity primary key,
  custody_id integer not null references public.employee_custodies(id) on delete cascade,
  settlement_number varchar(50) not null unique,
  date date not null,
  amount numeric(15,2) not null,
  type varchar(30) not null default 'expense',
  description text not null,
  treasury_id integer references public.treasuries(id),
  notes text,
  created_at timestamp default now()
);

-- الحضور والانصراف اليومي
create table if not exists public.attendance_days (
  id integer generated always as identity primary key,
  employee_id integer not null references public.employees(id) on delete cascade,
  work_date date not null,
  check_in varchar(5),
  check_out varchar(5),
  worked_hours numeric(8,2) not null default 0.00,
  regular_hours numeric(8,2) not null default 0.00,
  overtime_hours numeric(8,2) not null default 0.00,
  status varchar(30) not null default 'present',
  notes text,
  created_at timestamp default now()
);

-- الرواتب
create table if not exists public.payrolls (
  id integer generated always as identity primary key,
  payroll_number varchar(50) not null unique,
  employee_id integer not null references public.employees(id) on delete cascade,
  treasury_id integer references public.treasuries(id),
  month_period varchar(10) not null,
  base_salary numeric(15,2) not null,
  allowance_rate numeric(15,2) default 0.00,
  allowance_days integer default 0,
  allowances numeric(15,2) default 0.00,
  bonuses numeric(15,2) default 0.00,
  daily_rate numeric(15,2) default 0.00,
  hourly_rate numeric(15,2) default 0.00,
  regular_hours numeric(8,2) default 0.00,
  worked_hours numeric(8,2) default 0.00,
  short_hours numeric(8,2) default 0.00,
  short_hours_deduction numeric(15,2) default 0.00,
  attendance_pay numeric(15,2) default 0.00,
  overtime_hours numeric(8,2) default 0.00,
  overtime_amount numeric(15,2) default 0.00,
  annual_leave_days integer default 0,
  other_leave_days numeric(5,2) default 0.00,
  other_leave_ratio numeric(5,2) default 1.00,
  leave_deduction numeric(15,2) default 0.00,
  deductions numeric(15,2) default 0.00,
  advance_deduction numeric(15,2) default 0.00,
  net_salary numeric(15,2) not null,
  status varchar(20) not null default 'draft',
  paid_date date,
  notes text,
  created_at timestamp default now()
);

-- أطراف قيود اليومية
create table if not exists public.journal_entry_lines (
  id integer generated always as identity primary key,
  entry_id integer not null references public.journal_entries(id) on delete cascade,
  account_code varchar(50) not null,
  account_name varchar(255) not null,
  party_source varchar(50),
  party_id integer,
  party_key varchar(100),
  debit numeric(15,2) not null default 0.00,
  credit numeric(15,2) not null default 0.00,
  notes text
);

-- جرد المخزن
create table if not exists public.inventory_stocktakes (
  id integer generated always as identity primary key,
  take_number varchar(50) not null unique,
  date date not null,
  status varchar(20) not null default 'draft',
  total_value numeric(15,2) not null default 0.00,
  diff_value numeric(15,2) not null default 0.00,
  notes text,
  created_by varchar(100) default '',
  created_at timestamp default now()
);

create table if not exists public.inventory_stocktake_lines (
  id integer generated always as identity primary key,
  stocktake_id integer not null references public.inventory_stocktakes(id) on delete cascade,
  item_id integer not null references public.inventory_items(id) on delete cascade,
  book_qty numeric(12,2) not null default 0.00,
  actual_qty numeric(12,2) not null default 0.00,
  diff_qty numeric(12,2) not null default 0.00,
  unit_price numeric(15,2) not null default 0.00,
  diff_value numeric(15,2) not null default 0.00
);

-- ============================================================
-- ثالثاً: فهارس الأداء
-- ============================================================

create index if not exists idx_customers_name on public.customers(name);
create index if not exists idx_suppliers_name on public.suppliers(name);
create index if not exists idx_employees_name on public.employees(name);
create index if not exists idx_invoices_customer on public.invoices(customer_id);
create index if not exists idx_invoices_date on public.invoices(issue_date);
create index if not exists idx_invoice_items_invoice on public.invoice_items(invoice_id);
create index if not exists idx_purchase_bills_supplier on public.purchase_bills(supplier_id);
create index if not exists idx_purchase_bill_items_bill on public.purchase_bill_items(bill_id);
create index if not exists idx_expenses_category on public.expenses(category_id);
create index if not exists idx_expenses_date on public.expenses(date);
create index if not exists idx_treasury_tx_treasury on public.treasury_transactions(treasury_id);
create index if not exists idx_treasury_tx_date on public.treasury_transactions(date);
create index if not exists idx_attendance_days_emp on public.attendance_days(employee_id, work_date);
create index if not exists idx_payrolls_employee on public.payrolls(employee_id);
create index if not exists idx_journal_entries_date on public.journal_entries(date);
create index if not exists idx_journal_lines_entry on public.journal_entry_lines(entry_id);
create index if not exists idx_journal_lines_account on public.journal_entry_lines(account_code);
create index if not exists idx_chart_accounts_type on public.chart_of_accounts(type);
create index if not exists idx_inventory_items_category on public.inventory_items(category);
create index if not exists idx_advances_employee on public.employee_advances(employee_id);
create index if not exists idx_custodies_employee on public.employee_custodies(employee_id);

-- ============================================================
-- رابعاً: البيانات الابتدائية (لن تتكرر عند إعادة التنفيذ)
-- ============================================================

-- حساب مدير النظام الأول — الدخول: admin / admin123
insert into public.users (username, full_name, password_hash, role, title)
values (
  'admin',
  'مدير النظام',
  'a1b2c3d4e5f60718:bb2b5e7fe90a5873b38e440bdb252b705addf3bcf8a822a14f03c6a98d17e8376d0d85c118f6a5e820bc7e84d778197b1d9450e44ca6f1a4e9db1a0b4f44b0f7',
  'admin',
  'مدير عام'
)
on conflict (username) do nothing;

-- سجل الإعدادات الافتراضي
insert into public.settings (company_name)
select 'شركة النماء للتجارة والخدمات'
where not exists (select 1 from public.settings);

-- شجرة الحسابات الأساسية
insert into public.chart_of_accounts (code, name, type, notes) values
  ('1101', 'النقدية بالخزينة', 'asset', 'حساب النقدية'),
  ('1102', 'البنوك', 'asset', 'الحسابات البنكية'),
  ('1201', 'العملاء', 'asset', 'الذمم المدينة'),
  ('1301', 'المخزون', 'asset', 'قيمة المخزون'),
  ('2101', 'الموردون', 'liability', 'الذمم الدائنة'),
  ('2105', 'ضريبة القيمة المضافة', 'liability', 'صافي ضريبة القيمة المضافة'),
  ('3101', 'رأس المال', 'equity', 'حقوق الملكية'),
  ('4101', 'إيرادات المبيعات والخدمات', 'revenue', 'صافي الإيرادات'),
  ('5101', 'تكلفة المشتريات', 'expense', 'تكلفة المشتريات والبضاعة'),
  ('5201', 'المصروفات التشغيلية', 'expense', 'المصاريف الإدارية والتشغيلية'),
  ('5301', 'أجور ومرتبات الموظفين', 'expense', 'مصروف الرواتب')
on conflict (code) do nothing;

-- تصنيفات المصاريف الافتراضية
insert into public.expense_categories (name, type, monthly_budget, description)
select * from (values
  ('إيجارات ومقرات', 'operating', 35000, 'إيجار المكتب الرئيسي والمخازن'),
  ('كهرباء ومياه ومرافق', 'operating', 12000, 'فواتير الكهرباء والمياه والإنترنت'),
  ('تكاليف شحن ونقل', 'direct', 25000, 'مصاريف شحن البضائع والسيارات'),
  ('تسويق وإعلانات', 'marketing', 20000, 'حملات إعلانات ومطبوعات'),
  ('أدوات مكتبية وبوفيه', 'admin', 5000, 'مستلزمات مكتبية')
) as v(name, type, monthly_budget, description)
where not exists (select 1 from public.expense_categories);

-- خزينة رئيسية افتراضية
insert into public.treasuries (code, name, type, balance, is_default, notes)
select 'TR-001', 'الخزينة الرئيسية', 'cash', 0, true, 'الخزينة الافتراضية للنظام'
where not exists (select 1 from public.treasuries);

commit;

-- ============================================================
-- تم إنشاء 28 جدولاً + الفهارس + البيانات الابتدائية.
-- بيانات الدخول:
--   اسم المستخدم: admin
--   كلمة المرور:  admin123  (غيّرها بعد أول دخول من الإعدادات)
-- ============================================================
