-- ============================================================
-- نظام الحسابات: الجداول الأساسية المتوافقة مع Supabase PostgreSQL
-- شجرة الحسابات + القيود اليومية + العملاء + الموردين
-- يمكن تنفيذ الملف أكثر من مرة بأمان من Supabase SQL Editor.
-- ============================================================

begin;

-- 1) العملاء
create table if not exists public.customers (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  phone varchar(50),
  email varchar(100),
  address text,
  tax_number varchar(100),
  credit_limit numeric(15,2) not null default 0.00,
  balance numeric(15,2) not null default 0.00,
  notes text,
  created_at timestamp without time zone not null default now()
);

-- 2) الموردون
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
  created_at timestamp without time zone not null default now()
);

-- 3) شجرة / دليل الحسابات
create table if not exists public.chart_of_accounts (
  id integer generated always as identity primary key,
  code varchar(50) not null unique,
  name varchar(255) not null,
  type varchar(50) not null default 'asset'
    check (type in ('asset', 'liability', 'equity', 'revenue', 'expense')),
  notes text,
  is_active boolean not null default true,
  created_at timestamp without time zone not null default now()
);

-- 4) رأس قيد اليومية
create table if not exists public.journal_entries (
  id integer generated always as identity primary key,
  entry_number varchar(50) not null unique,
  date date not null,
  description text not null,
  total_debit numeric(15,2) not null default 0.00,
  total_credit numeric(15,2) not null default 0.00,
  status varchar(20) not null default 'posted',
  created_at timestamp without time zone not null default now(),
  constraint journal_entry_balanced check (total_debit = total_credit)
);

-- 5) أطراف قيد اليومية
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
  notes text,
  constraint journal_line_one_side check (
    (debit > 0 and credit = 0) or
    (credit > 0 and debit = 0) or
    (debit = 0 and credit = 0)
  )
);

-- فهارس مهمة للأداء
create index if not exists idx_customers_name on public.customers(name);
create index if not exists idx_suppliers_name on public.suppliers(name);
create index if not exists idx_chart_accounts_type on public.chart_of_accounts(type);
create index if not exists idx_journal_entries_date on public.journal_entries(date);
create index if not exists idx_journal_lines_entry on public.journal_entry_lines(entry_id);
create index if not exists idx_journal_lines_account on public.journal_entry_lines(account_code);
create index if not exists idx_journal_lines_party on public.journal_entry_lines(party_source, party_id);

-- الحسابات الأساسية (لن تتكرر بسبب on conflict)
insert into public.chart_of_accounts (code, name, type, notes)
values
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

commit;
