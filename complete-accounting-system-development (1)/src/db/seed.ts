import { db } from "./index";
import {
  settings,
  treasuries,
  customers,
  suppliers,
  expenseCategories,
  expenses,
  invoices,
  invoiceItems,
  purchaseBills,
  purchaseBillItems,
  employees,
  employeeAdvances,
  payrolls,
  treasuryTransactions,
  journalEntries,
  journalEntryLines,
  users,
  chartOfAccounts,
} from "./schema";
import { count } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";

const DEFAULT_ACCOUNTS = [
  { code: "1101", name: "النقدية بالخزينة", type: "asset" },
  { code: "1102", name: "البنك", type: "asset" },
  { code: "1201", name: "العملاء", type: "asset" },
  { code: "2101", name: "الموردون", type: "liability" },
  { code: "2105", name: "ضريبة القيمة المضافة", type: "liability" },
  { code: "3101", name: "رأس المال", type: "equity" },
  { code: "4101", name: "إيرادات المبيعات والخدمات", type: "revenue" },
  { code: "5101", name: "تكلفة المشتريات", type: "expense" },
  { code: "5201", name: "المصاريف التشغيلية", type: "expense" },
  { code: "5301", name: "أجور ومرتبات الموظفين", type: "expense" },
];

export async function seedDatabaseIfEmpty() {
  try {
    const existingUsers = await db.select({ value: count() }).from(users);
    if (existingUsers[0]?.value === 0) {
      await db.insert(users).values({
        username: "admin",
        fullName: "مدير النظام",
        passwordHash: await hashPassword("admin123"),
        role: "admin",
        title: "مدير عام",
        permissions: [],
        isActive: true,
      });
      console.log("Default administrator created: admin / admin123");
    }

    const existingAccounts = await db.select({ value: count() }).from(chartOfAccounts);
    if (existingAccounts[0]?.value === 0) {
      await db.insert(chartOfAccounts).values(
        DEFAULT_ACCOUNTS.map((a) => ({
          code: a.code,
          name: a.name,
          type: a.type,
          isActive: true,
        }))
      );
      console.log("Default chart of accounts seeded");
    }

    const existingTreasuries = await db.select({ value: count() }).from(treasuries);
    if (existingTreasuries[0]?.value > 0) {
      return; // Already seeded
    }

    console.log("Seeding initial database content...");

    // 1. Settings (only if the runtime bootstrap has not created it already)
    const existingSettings = await db.select({ value: count() }).from(settings);
    if (existingSettings[0]?.value === 0) {
      await db.insert(settings).values({
        companyName: "شركة الرواد للتجارة والمقاولات العامة",
        companyAddress: "القاهرة، البرج الإداري، شارع التحرير",
        companyPhone: "01012345678",
        companyEmail: "info@alruwad.com",
        taxNumber: "349-882-901",
        commercialRegister: "10984",
        currencySymbol: "ج.م",
        appName: "المُحاسِب الذكي",
        appTagline: "البرنامج المالي المتكامل",
        defaultVatRate: "14.00",
      });
    }

    // 2. Treasuries
    const [mainTreasury] = await db
      .insert(treasuries)
      .values({
        code: "TR-001",
        name: "الخزينة الرئيسية",
        type: "cash",
        balance: "150000.00",
        isDefault: true,
        notes: "خزينة مقر الشركة الرئيسي",
      })
      .returning();

    const [bankAccount] = await db
      .insert(treasuries)
      .values({
        code: "BNK-001",
        name: "حساب البنك الأهلي المصري",
        type: "bank",
        bankName: "البنك الأهلي المصري",
        accountNumber: "EG98000200019283746501928374",
        balance: "485000.00",
        isDefault: false,
        notes: "حساب الجاري - فرع الدقي",
      })
      .returning();

    const [pettyCash] = await db
      .insert(treasuries)
      .values({
        code: "TR-002",
        name: "عهد النثريات اليومية",
        type: "cash",
        balance: "12500.00",
        isDefault: false,
        notes: "عهدة المصروفات النثرية السريعة",
      })
      .returning();

    // 3. Customers
    const [c1] = await db
      .insert(customers)
      .values({
        code: "CUST-001",
        name: "شركة الأمل للمقاولات والتطوير",
        phone: "01099887766",
        email: "contact@alamal-dev.com",
        address: "مدينة نصر - القاهرة",
        taxNumber: "889-112-003",
        creditLimit: "200000.00",
        balance: "45000.00",
        notes: "عميل مميز - سداد خلال 30 يوماً",
      })
      .returning();

    const [c2] = await db
      .insert(customers)
      .values({
        code: "CUST-002",
        name: "مجموعة الشروق التجارية",
        phone: "01122334455",
        email: "purchases@alshorouk.eg",
        address: "6 أكتوبر - الجيزة",
        taxNumber: "452-998-114",
        creditLimit: "150000.00",
        balance: "28500.00",
        notes: "عميل بريميوم",
      })
      .returning();

    const [c3] = await db
      .insert(customers)
      .values({
        code: "CUST-003",
        name: "مؤسسة النور للتجهيزات",
        phone: "01234567890",
        email: "info@alnoor.com",
        address: "التجمع الخامس - القاهرة الجديدة",
        taxNumber: "771-002-883",
        creditLimit: "100000.00",
        balance: "0.00",
        notes: "عميل نقدي",
      })
      .returning();

    // 4. Suppliers
    const [s1] = await db
      .insert(suppliers)
      .values({
        code: "SUP-001",
        name: "شركة الحديد والصلب الحديثة",
        phone: "01000111222",
        email: "sales@modernsteel.com",
        address: "المنطقة الصناعية - العاشر من رمضان",
        taxNumber: "998-223-104",
        balance: "62000.00",
        notes: "مورد مواد خام أساسية",
      })
      .returning();

    const [s2] = await db
      .insert(suppliers)
      .values({
        code: "SUP-002",
        name: "مصنع النيل للتعبئة والتغليف",
        phone: "01144556677",
        email: "orders@nilepack.com",
        address: "العبور - القليوبية",
        taxNumber: "331-554-992",
        balance: "18400.00",
        notes: "مورد كراتين ومواد تغليف",
      })
      .returning();

    const [s3] = await db
      .insert(suppliers)
      .values({
        code: "SUP-003",
        name: "مؤسسة التكنولوجيا المتقدمة",
        phone: "01288776655",
        email: "info@advtech.eg",
        address: "المهندسين - الجيزة",
        taxNumber: "665-221-884",
        balance: "0.00",
        notes: "توريد أجهزة حاسب وصيانة شبكات",
      })
      .returning();

    // 5. Expense Categories
    const [cat1] = await db
      .insert(expenseCategories)
      .values({
        name: "إيجارات ومقرات",
        type: "operating",
        monthlyBudget: "35000.00",
        description: "إيجار المكتب الرئيسي والمخازن",
      })
      .returning();

    const [cat2] = await db
      .insert(expenseCategories)
      .values({
        name: "كهرباء ومياه ومرافق",
        type: "operating",
        monthlyBudget: "12000.00",
        description: "فواتير الكهرباء والمياه والإنترنت",
      })
      .returning();

    const [cat3] = await db
      .insert(expenseCategories)
      .values({
        name: "تكاليف شحن ونقل",
        type: "direct",
        monthlyBudget: "25000.00",
        description: "مصاريف شحن البضائع والسيارات",
      })
      .returning();

    const [cat4] = await db
      .insert(expenseCategories)
      .values({
        name: "تسويق وإعلانات",
        type: "marketing",
        monthlyBudget: "20000.00",
        description: "حملات إعلانات ممولة ومطبوعات",
      })
      .returning();

    const [cat5] = await db
      .insert(expenseCategories)
      .values({
        name: "أدوات مكتبية وبوفيه",
        type: "admin",
        monthlyBudget: "5000.00",
        description: "مستلزمات مكتبية ومأكولات الموظفين",
      })
      .returning();

    // 6. Expenses
    await db.insert(expenses).values([
      {
        expenseNumber: "EXP-2025-001",
        categoryId: cat1.id,
        treasuryId: bankAccount.id,
        title: "سداد إيجار مقر الشركة - شهر مايو",
        amount: "30000.00",
        date: "2025-05-01",
        paidTo: "شركة الهدى للتطوير العقاري",
        paymentMethod: "bank_transfer",
        receiptRef: "REC-9912",
        notes: "تم السداد عن طريق تحويل بنكي",
      },
      {
        expenseNumber: "EXP-2025-002",
        categoryId: cat2.id,
        treasuryId: pettyCash.id,
        title: "فاتورة إنترنت وتليفونات الفرع الرئيسي",
        amount: "2450.00",
        date: "2025-05-05",
        paidTo: "المصرية للاتصالات",
        paymentMethod: "cash",
        receiptRef: "WE-88392",
        notes: "فاتورة إنترنت فايبر للشركة",
      },
      {
        expenseNumber: "EXP-2025-003",
        categoryId: cat4.id,
        treasuryId: bankAccount.id,
        title: "حملة تسويق إلكتروني على وسائل التواصل",
        amount: "8500.00",
        date: "2025-05-10",
        paidTo: "وكالة أبعاد للدعاية",
        paymentMethod: "bank_transfer",
        receiptRef: "ADV-104",
        notes: "حملة ترويجية لمنتجات الشركة الجديدة",
      },
      {
        expenseNumber: "EXP-2025-004",
        categoryId: cat5.id,
        treasuryId: pettyCash.id,
        title: "شراء أحبار وأوراق طباعة وبوفيه",
        amount: "1850.00",
        date: "2025-05-12",
        paidTo: "مكتبة الفجر",
        paymentMethod: "cash",
        receiptRef: "STAT-09",
        notes: "أدوات كتابية ومشروبات للضيوف",
      },
    ]);

    // 7. Employees
    const [emp1] = await db
      .insert(employees)
      .values({
        code: "EMP-001",
        name: "أحمد محمود العبد",
        jobTitle: "مدير الحسابات",
        department: "المالية",
        phone: "01011223344",
        nationalId: "29201011200192",
        baseSalary: "18000.00",
        allowanceRate: "100.00",
        allowanceDays: 30,
        allowances: "3000.00",
        joiningDate: "2022-01-15",
        status: "active",
        notes: "المسؤول المالي العام",
      })
      .returning();

    const [emp2] = await db
      .insert(employees)
      .values({
        code: "EMP-002",
        name: "سارة محمد إبراهيم",
        jobTitle: "مهندسة برمجيات",
        department: "تكنولوجيا المعلومات",
        phone: "01122334455",
        nationalId: "29505121400876",
        baseSalary: "15000.00",
        allowanceRate: "80.00",
        allowanceDays: 25,
        allowances: "2000.00",
        joiningDate: "2023-03-01",
        status: "active",
        notes: "مسؤولة تطوير النظام",
      })
      .returning();

    const [emp3] = await db
      .insert(employees)
      .values({
        code: "EMP-003",
        name: "محمود حسن السيد",
        jobTitle: "مشرف مبيعات",
        department: "المبيعات",
        phone: "01233445566",
        nationalId: "28811021500332",
        baseSalary: "12000.00",
        allowanceRate: "200.00",
        allowanceDays: 20,
        allowances: "4000.00",
        joiningDate: "2021-06-10",
        status: "active",
        notes: "عمولات حافز تحقيق التارقت",
      })
      .returning();

    // 8. Advances (سلف)
    await db.insert(employeeAdvances).values({
      advanceNumber: "ADV-2025-001",
      employeeId: emp3.id,
      treasuryId: mainTreasury.id,
      amount: "3000.00",
      repaidAmount: "1000.00",
      date: "2025-05-02",
      status: "active",
      notes: "سلفة طارئة لحين موعد المرتب",
    });

    // 9. Payrolls
    await db.insert(payrolls).values([
      {
        payrollNumber: "PAY-2025-04-01",
        employeeId: emp1.id,
        treasuryId: bankAccount.id,
        monthPeriod: "2025-04",
        baseSalary: "18000.00",
        allowanceRate: "100.00",
        allowanceDays: 30,
        allowances: "3000.00",
        bonuses: "1000.00",
        deductions: "0.00",
        advanceDeduction: "0.00",
        netSalary: "22000.00",
        status: "paid",
        paidDate: "2025-04-30",
        notes: "مرتب شهر أبريل 2025",
      },
      {
        payrollNumber: "PAY-2025-04-02",
        employeeId: emp2.id,
        treasuryId: bankAccount.id,
        monthPeriod: "2025-04",
        baseSalary: "15000.00",
        allowanceRate: "80.00",
        allowanceDays: 25,
        allowances: "2000.00",
        bonuses: "500.00",
        deductions: "0.00",
        advanceDeduction: "0.00",
        netSalary: "17500.00",
        status: "paid",
        paidDate: "2025-04-30",
        notes: "مرتب شهر أبريل 2025",
      },
      {
        payrollNumber: "PAY-2025-05-01",
        employeeId: emp1.id,
        treasuryId: bankAccount.id,
        monthPeriod: "2025-05",
        baseSalary: "18000.00",
        allowanceRate: "100.00",
        allowanceDays: 30,
        allowances: "3000.00",
        bonuses: "1500.00",
        deductions: "0.00",
        advanceDeduction: "0.00",
        netSalary: "22500.00",
        status: "draft",
        notes: "مرتب شهر مايو - جاهز للصرف",
      },
    ]);

    // 10. Invoices
    const [inv1] = await db
      .insert(invoices)
      .values({
        invoiceNumber: "INV-2025-001",
        customerId: c1.id,
        treasuryId: bankAccount.id,
        type: "sale",
        issueDate: "2025-05-02",
        dueDate: "2025-06-02",
        subtotal: "100000.00",
        taxRate: "14.00",
        taxAmount: "14000.00",
        discountAmount: "4000.00",
        totalAmount: "110000.00",
        paidAmount: "65000.00",
        status: "partial",
        notes: "فاتورة توريد تركيب أنظمة مراقبة",
      })
      .returning();

    await db.insert(invoiceItems).values([
      {
        invoiceId: inv1.id,
        itemDescription: "توريد وتركيب كاميرات مراقبة هيكفيجن 8 ميجا",
        quantity: "20.00",
        unitPrice: "3500.00",
        total: "70000.00",
      },
      {
        invoiceId: inv1.id,
        itemDescription: "أجهزة تسجيل رقمية DVR 32 قناة",
        quantity: "2.00",
        unitPrice: "15000.00",
        total: "30000.00",
      },
    ]);

    const [inv2] = await db
      .insert(invoices)
      .values({
        invoiceNumber: "INV-2025-002",
        customerId: c2.id,
        treasuryId: mainTreasury.id,
        type: "sale",
        issueDate: "2025-05-08",
        dueDate: "2025-05-25",
        subtotal: "25000.00",
        taxRate: "14.00",
        taxAmount: "3500.00",
        discountAmount: "0.00",
        totalAmount: "28500.00",
        paidAmount: "0.00",
        status: "unpaid",
        notes: "خدمات دعم فني وبرمجيات",
      })
      .returning();

    await db.insert(invoiceItems).values([
      {
        invoiceId: inv2.id,
        itemDescription: "عقد صيانة سنوي خوادم وشبكات",
        quantity: "1.00",
        unitPrice: "25000.00",
        total: "25000.00",
      },
    ]);

    // 11. Purchase Bills
    const [pb1] = await db
      .insert(purchaseBills)
      .values({
        billNumber: "PUR-2025-001",
        supplierId: s1.id,
        treasuryId: bankAccount.id,
        type: "purchase",
        issueDate: "2025-04-28",
        dueDate: "2025-05-28",
        subtotal: "80000.00",
        taxRate: "14.00",
        taxAmount: "11200.00",
        discountAmount: "2000.00",
        totalAmount: "89200.00",
        paidAmount: "27200.00",
        status: "partial",
        notes: "فاتورة شراء حديد تسليح ومواد بناء",
      })
      .returning();

    await db.insert(purchaseBillItems).values([
      {
        billId: pb1.id,
        itemDescription: "حديد تسليح 12 مم ممتاز",
        quantity: "2.00",
        unitPrice: "40000.00",
        total: "80000.00",
      },
    ]);

    // 12. Treasury Transactions
    await db.insert(treasuryTransactions).values([
      {
        txNumber: "TX-2025-001",
        treasuryId: mainTreasury.id,
        type: "deposit",
        amount: "150000.00",
        date: "2025-05-01",
        category: "manual",
        referenceType: "capital",
        description: "رصيد بداية المدة للشركة في الخزينة الرئيسية",
        balanceAfter: "150000.00",
      },
      {
        txNumber: "TX-2025-002",
        treasuryId: bankAccount.id,
        type: "deposit",
        amount: "500000.00",
        date: "2025-05-01",
        category: "manual",
        referenceType: "capital",
        description: "رصيد افتتاح الحساب البنكي",
        balanceAfter: "500000.00",
      },
      {
        txNumber: "TX-2025-003",
        treasuryId: bankAccount.id,
        type: "deposit",
        amount: "65000.00",
        date: "2025-05-03",
        category: "customer_payment",
        referenceType: "invoice",
        referenceId: inv1.id,
        description: "دفعة من شركة الأمل للمقاولات - فاتورة INV-2025-001",
        balanceAfter: "565000.00",
      },
      {
        txNumber: "TX-2025-004",
        treasuryId: bankAccount.id,
        type: "withdrawal",
        amount: "30000.00",
        date: "2025-05-01",
        category: "expense",
        referenceType: "expense",
        description: "سداد إيجار مقر الشركة",
        balanceAfter: "535000.00",
      },
      {
        txNumber: "TX-2025-005",
        treasuryId: bankAccount.id,
        type: "withdrawal",
        amount: "27200.00",
        date: "2025-05-04",
        category: "supplier_payment",
        referenceType: "bill",
        referenceId: pb1.id,
        description: "دفعة مقدمة لمورد شركة الحديد والصلب الحديثة",
        balanceAfter: "507800.00",
      },
    ]);

    // 13. Journal Entries
    const [je1] = await db
      .insert(journalEntries)
      .values({
        entryNumber: "JV-2025-001",
        date: "2025-05-02",
        description: "قيد إثبات فاتورة مبيعات INV-2025-001 - شركة الأمل",
        totalDebit: "110000.00",
        totalCredit: "110000.00",
        status: "posted",
      })
      .returning();

    await db.insert(journalEntryLines).values([
      {
        entryId: je1.id,
        accountCode: "1101",
        accountName: "حساب العملاء - شركة الأمل",
        debit: "110000.00",
        credit: "0.00",
        notes: "قيمة الفاتورة الإجمالية شاملة الضريبة",
      },
      {
        entryId: je1.id,
        accountCode: "4101",
        accountName: "إيرادات المبيعات",
        debit: "0.00",
        credit: "96000.00",
        notes: "صافي المبيعات بعد الخصم",
      },
      {
        entryId: je1.id,
        accountCode: "2105",
        accountName: "ضريبة القيمة المضافة المحصلة",
        debit: "0.00",
        credit: "14000.00",
        notes: "ضريبة 14%",
      },
    ]);

    console.log("Database seeded successfully!");
  } catch (err) {
    console.error("Error seeding database:", err);
  }
}
