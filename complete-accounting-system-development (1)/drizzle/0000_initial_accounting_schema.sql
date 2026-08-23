CREATE TABLE "advance_installments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "advance_installments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"advance_id" integer NOT NULL,
	"installment_no" integer NOT NULL,
	"due_month" varchar(10) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"paid_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"paid_date" date,
	"payroll_id" integer,
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_days" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attendance_days_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"employee_id" integer NOT NULL,
	"work_date" date NOT NULL,
	"check_in" varchar(5),
	"check_out" varchar(5),
	"worked_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"regular_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"overtime_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"status" varchar(30) DEFAULT 'present' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attendance_records_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"record_number" varchar(50) NOT NULL,
	"employee_id" integer NOT NULL,
	"month_period" varchar(10) NOT NULL,
	"overtime_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"regular_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"worked_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"short_hours" numeric(8, 2) DEFAULT '0.00' NOT NULL,
	"present_days" integer DEFAULT 0 NOT NULL,
	"holiday_days" integer DEFAULT 0 NOT NULL,
	"annual_leave_days" integer DEFAULT 0 NOT NULL,
	"other_leave_days" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"other_leave_ratio" numeric(5, 2) DEFAULT '1.00' NOT NULL,
	"absence_days" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "attendance_records_record_number_unique" UNIQUE("record_number")
);
--> statement-breakpoint
CREATE TABLE "chart_of_accounts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chart_of_accounts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(50) DEFAULT 'asset' NOT NULL,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "chart_of_accounts_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "custody_settlements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "custody_settlements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"custody_id" integer NOT NULL,
	"settlement_number" varchar(50) NOT NULL,
	"date" date NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"type" varchar(30) DEFAULT 'expense' NOT NULL,
	"description" text NOT NULL,
	"treasury_id" integer,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "custody_settlements_settlement_number_unique" UNIQUE("settlement_number")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "customers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"phone" varchar(50),
	"email" varchar(100),
	"address" text,
	"tax_number" varchar(100),
	"credit_limit" numeric(15, 2) DEFAULT '0.00',
	"balance" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "customers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "employee_advances" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "employee_advances_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"advance_number" varchar(50) NOT NULL,
	"employee_id" integer NOT NULL,
	"treasury_id" integer NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"repaid_amount" numeric(15, 2) DEFAULT '0.00',
	"installment_count" integer DEFAULT 1 NOT NULL,
	"installment_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"start_month" varchar(10),
	"date" date NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "employee_advances_advance_number_unique" UNIQUE("advance_number")
);
--> statement-breakpoint
CREATE TABLE "employee_custodies" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "employee_custodies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"custody_number" varchar(50) NOT NULL,
	"employee_id" integer NOT NULL,
	"treasury_id" integer NOT NULL,
	"title" varchar(255) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"settled_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"remaining_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"date" date NOT NULL,
	"due_date" date,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "employee_custodies_custody_number_unique" UNIQUE("custody_number")
);
--> statement-breakpoint
CREATE TABLE "employees" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "employees_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"job_title" varchar(255) NOT NULL,
	"department" varchar(255) DEFAULT 'عام',
	"phone" varchar(50),
	"national_id" varchar(100),
	"base_salary" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"allowance_rate" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"allowance_days" integer DEFAULT 0 NOT NULL,
	"allowances" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"daily_hours" numeric(5, 2) DEFAULT '9.00' NOT NULL,
	"work_days_per_month" integer DEFAULT 30 NOT NULL,
	"overtime_multiplier" numeric(5, 2) DEFAULT '1.50' NOT NULL,
	"annual_leave_entitlement" integer DEFAULT 22 NOT NULL,
	"annual_leave_balance" integer DEFAULT 22 NOT NULL,
	"joining_date" date,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "employees_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "expense_categories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "expense_categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(255) NOT NULL,
	"type" varchar(50) DEFAULT 'operating' NOT NULL,
	"monthly_budget" numeric(15, 2) DEFAULT '0.00',
	"description" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "expenses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"expense_number" varchar(50) NOT NULL,
	"category_id" integer NOT NULL,
	"treasury_id" integer NOT NULL,
	"title" text NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"date" date NOT NULL,
	"paid_to" varchar(255),
	"payment_method" varchar(50) DEFAULT 'cash',
	"receipt_ref" varchar(100),
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "expenses_expense_number_unique" UNIQUE("expense_number")
);
--> statement-breakpoint
CREATE TABLE "inventory_items" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "inventory_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"category" varchar(80) DEFAULT 'عام' NOT NULL,
	"type" varchar(20) DEFAULT 'stock' NOT NULL,
	"unit" varchar(30) DEFAULT 'قطعة' NOT NULL,
	"quantity" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"min_quantity" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"unit_price" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"location" varchar(150) DEFAULT '',
	"condition" varchar(50) DEFAULT 'جيد',
	"last_stocktake_date" date,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "inventory_items_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "inventory_stocktake_lines" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "inventory_stocktake_lines_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"stocktake_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"book_qty" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"actual_qty" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"diff_qty" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"unit_price" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"diff_value" numeric(15, 2) DEFAULT '0.00' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_stocktakes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "inventory_stocktakes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"take_number" varchar(50) NOT NULL,
	"date" date NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"total_value" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"diff_value" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_by" varchar(100) DEFAULT '',
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "inventory_stocktakes_take_number_unique" UNIQUE("take_number")
);
--> statement-breakpoint
CREATE TABLE "invoice_items" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "invoice_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"invoice_id" integer NOT NULL,
	"item_description" text NOT NULL,
	"quantity" numeric(10, 2) DEFAULT '1.00' NOT NULL,
	"unit_price" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"total" numeric(15, 2) DEFAULT '0.00' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "invoices_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"invoice_number" varchar(50) NOT NULL,
	"customer_id" integer NOT NULL,
	"treasury_id" integer,
	"type" varchar(20) DEFAULT 'sale' NOT NULL,
	"issue_date" date NOT NULL,
	"due_date" date,
	"subtotal" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT '14.00',
	"tax_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"discount_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"total_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"paid_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"status" varchar(20) DEFAULT 'unpaid' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "invoices_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "journal_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"entry_number" varchar(50) NOT NULL,
	"date" date NOT NULL,
	"description" text NOT NULL,
	"total_debit" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"total_credit" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"status" varchar(20) DEFAULT 'posted',
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "journal_entries_entry_number_unique" UNIQUE("entry_number")
);
--> statement-breakpoint
CREATE TABLE "journal_entry_lines" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "journal_entry_lines_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"entry_id" integer NOT NULL,
	"account_code" varchar(50) NOT NULL,
	"account_name" varchar(255) NOT NULL,
	"party_source" varchar(50),
	"party_id" integer,
	"party_key" varchar(100),
	"debit" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"credit" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "payrolls" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "payrolls_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"payroll_number" varchar(50) NOT NULL,
	"employee_id" integer NOT NULL,
	"treasury_id" integer,
	"month_period" varchar(10) NOT NULL,
	"base_salary" numeric(15, 2) NOT NULL,
	"allowance_rate" numeric(15, 2) DEFAULT '0.00',
	"allowance_days" integer DEFAULT 0,
	"allowances" numeric(15, 2) DEFAULT '0.00',
	"bonuses" numeric(15, 2) DEFAULT '0.00',
	"daily_rate" numeric(15, 2) DEFAULT '0.00',
	"hourly_rate" numeric(15, 2) DEFAULT '0.00',
	"regular_hours" numeric(8, 2) DEFAULT '0.00',
	"worked_hours" numeric(8, 2) DEFAULT '0.00',
	"short_hours" numeric(8, 2) DEFAULT '0.00',
	"short_hours_deduction" numeric(15, 2) DEFAULT '0.00',
	"attendance_pay" numeric(15, 2) DEFAULT '0.00',
	"overtime_hours" numeric(8, 2) DEFAULT '0.00',
	"overtime_amount" numeric(15, 2) DEFAULT '0.00',
	"annual_leave_days" integer DEFAULT 0,
	"other_leave_days" numeric(5, 2) DEFAULT '0.00',
	"other_leave_ratio" numeric(5, 2) DEFAULT '1.00',
	"leave_deduction" numeric(15, 2) DEFAULT '0.00',
	"deductions" numeric(15, 2) DEFAULT '0.00',
	"advance_deduction" numeric(15, 2) DEFAULT '0.00',
	"net_salary" numeric(15, 2) NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"paid_date" date,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "payrolls_payroll_number_unique" UNIQUE("payroll_number")
);
--> statement-breakpoint
CREATE TABLE "purchase_bill_items" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "purchase_bill_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"bill_id" integer NOT NULL,
	"item_description" text NOT NULL,
	"quantity" numeric(10, 2) DEFAULT '1.00' NOT NULL,
	"unit_price" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"total" numeric(15, 2) DEFAULT '0.00' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_bills" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "purchase_bills_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"bill_number" varchar(50) NOT NULL,
	"supplier_id" integer NOT NULL,
	"treasury_id" integer,
	"type" varchar(20) DEFAULT 'purchase' NOT NULL,
	"issue_date" date NOT NULL,
	"due_date" date,
	"subtotal" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT '14.00',
	"tax_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"discount_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"total_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"paid_amount" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"status" varchar(20) DEFAULT 'unpaid' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_bills_bill_number_unique" UNIQUE("bill_number")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sessions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "settings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"company_name" varchar(255) DEFAULT 'شركة النماء للتجارة والخدمات',
	"company_address" text DEFAULT 'القاهرة - جمهورية مصر العربية',
	"company_phone" varchar(50) DEFAULT '01000000000',
	"company_email" varchar(100) DEFAULT 'info@alnamaa.com',
	"tax_number" varchar(100) DEFAULT '123-456-789',
	"commercial_register" varchar(100) DEFAULT '987654',
	"currency_symbol" varchar(20) DEFAULT 'ج.م',
	"app_name" varchar(150) DEFAULT 'المُحاسِب الذكي',
	"app_tagline" varchar(200) DEFAULT 'البرنامج المالي المتكامل',
	"default_vat_rate" numeric(5, 2) DEFAULT '14.00',
	"default_daily_hours" numeric(5, 2) DEFAULT '9.00',
	"default_work_days_per_month" integer DEFAULT 30,
	"default_overtime_multiplier" numeric(5, 2) DEFAULT '1.50',
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "suppliers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"phone" varchar(50),
	"email" varchar(100),
	"address" text,
	"tax_number" varchar(100),
	"balance" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "suppliers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "treasuries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "treasuries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(50) DEFAULT 'cash' NOT NULL,
	"account_number" varchar(100),
	"bank_name" varchar(255),
	"balance" numeric(15, 2) DEFAULT '0.00' NOT NULL,
	"is_default" boolean DEFAULT false,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "treasuries_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "treasury_transactions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "treasury_transactions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tx_number" varchar(50) NOT NULL,
	"treasury_id" integer NOT NULL,
	"type" varchar(20) NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"date" date NOT NULL,
	"category" varchar(50) NOT NULL,
	"reference_type" varchar(50),
	"reference_id" integer,
	"description" text NOT NULL,
	"balance_after" numeric(15, 2) NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "treasury_transactions_tx_number_unique" UNIQUE("tx_number")
);
--> statement-breakpoint
CREATE TABLE "treasury_transfers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "treasury_transfers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"transfer_number" varchar(50) NOT NULL,
	"from_treasury_id" integer NOT NULL,
	"to_treasury_id" integer NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"date" date NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "treasury_transfers_transfer_number_unique" UNIQUE("transfer_number")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"username" varchar(80) NOT NULL,
	"full_name" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"role" varchar(30) DEFAULT 'user' NOT NULL,
	"title" varchar(255) DEFAULT '' NOT NULL,
	"permissions" jsonb DEFAULT '[]' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "advance_installments" ADD CONSTRAINT "advance_installments_advance_id_employee_advances_id_fk" FOREIGN KEY ("advance_id") REFERENCES "public"."employee_advances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_days" ADD CONSTRAINT "attendance_days_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custody_settlements" ADD CONSTRAINT "custody_settlements_custody_id_employee_custodies_id_fk" FOREIGN KEY ("custody_id") REFERENCES "public"."employee_custodies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custody_settlements" ADD CONSTRAINT "custody_settlements_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_advances" ADD CONSTRAINT "employee_advances_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_advances" ADD CONSTRAINT "employee_advances_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_custodies" ADD CONSTRAINT "employee_custodies_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_custodies" ADD CONSTRAINT "employee_custodies_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_category_id_expense_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."expense_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_stocktake_lines" ADD CONSTRAINT "inventory_stocktake_lines_stocktake_id_inventory_stocktakes_id_fk" FOREIGN KEY ("stocktake_id") REFERENCES "public"."inventory_stocktakes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_stocktake_lines" ADD CONSTRAINT "inventory_stocktake_lines_item_id_inventory_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."inventory_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entry_lines" ADD CONSTRAINT "journal_entry_lines_entry_id_journal_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_bill_items" ADD CONSTRAINT "purchase_bill_items_bill_id_purchase_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."purchase_bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_bills" ADD CONSTRAINT "purchase_bills_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_bills" ADD CONSTRAINT "purchase_bills_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_transactions" ADD CONSTRAINT "treasury_transactions_treasury_id_treasuries_id_fk" FOREIGN KEY ("treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_transfers" ADD CONSTRAINT "treasury_transfers_from_treasury_id_treasuries_id_fk" FOREIGN KEY ("from_treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_transfers" ADD CONSTRAINT "treasury_transfers_to_treasury_id_treasuries_id_fk" FOREIGN KEY ("to_treasury_id") REFERENCES "public"."treasuries"("id") ON DELETE no action ON UPDATE no action;