"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";

import { DashboardView } from "@/components/dashboard/DashboardView";
import { TreasuriesView } from "@/components/treasuries/TreasuriesView";
import { CustomersView } from "@/components/customers/CustomersView";
import { SuppliersView } from "@/components/suppliers/SuppliersView";
import { InvoicesView } from "@/components/invoices/InvoicesView";
import { PurchaseBillsView } from "@/components/purchase-bills/PurchaseBillsView";
import { ExpensesView } from "@/components/expenses/ExpensesView";
import { EmployeesView } from "@/components/employees/EmployeesView";
import { InventoryView } from "@/components/inventory/InventoryView";
import { JournalView } from "@/components/journal/JournalView";
import { ReportsView } from "@/components/reports/ReportsView";
import { SettingsView } from "@/components/settings/SettingsView";
import { LoginView } from "@/components/auth/LoginView";
import { useRealtime } from "@/hooks/useRealtime";
import { PrintPreviewHost } from "@/components/ui/PrintPreview";
import { canAccess } from "@/lib/permissions";
import { useAppSettings } from "@/lib/appSettings";

export default function AccountingApp() {
  const { t } = useAppSettings();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [liveEventCount, setLiveEventCount] = useState(0);

  // System Global Data
  const [settings, setSettings] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [treasuries, setTreasuries] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [purchaseBills, setPurchaseBills] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [advances, setAdvances] = useState<any[]>([]);
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [attendanceDays, setAttendanceDays] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [custodies, setCustodies] = useState<any[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [inventoryStocktakes, setInventoryStocktakes] = useState<any[]>([]);
  const [journalEntries, setJournalEntries] = useState<any[]>([]);

  useEffect(() => {
    initApp();
  }, []);

  // Keep the browser tab title synchronized with the customized program name.
  useEffect(() => {
    if (settings?.appName) {
      document.title = settings.appName;
    }
  }, [settings?.appName]);

  const initApp = async () => {
    setIsLoading(true);
    try {
      // Seed the first-run database, then restore any existing session.
      await fetch("/api/init");
      const sessionRes = await fetch("/api/auth/me");
      const sessionData = await sessionRes.json();
      if (sessionData.success && sessionData.user) {
        setCurrentUser(sessionData.user);
        setAuthenticated(true);
        await loadAllData();
      } else {
        setAuthenticated(false);
      }
    } catch (error) {
      console.error("Init Error:", error);
      setAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (username: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!data.success) return data.error || "تعذر تسجيل الدخول";
    setCurrentUser(data.user);
    setAuthenticated(true);
    setIsLoading(true);
    await loadAllData();
    setIsLoading(false);
    return null;
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setCurrentUser(null);
    setDashboardData(null);
  };

  // Vercel-compatible multi-user synchronization (periodic PostgreSQL refresh)
  useRealtime(async (event) => {
    if (authenticated) {
      // Only show a small badge when returning to the tab, not every poll.
      if (event.type === "tab-visible" || event.type === "window-focus") {
        setLiveEventCount((prev) => prev + 1);
        setTimeout(() => setLiveEventCount(0), 2500);
      }
      await loadAllData();
    }
  });

  // Permissions: keep the active tab within the user's allowed sections
  const canTab = (tab: string) => canAccess(currentUser?.role, currentUser?.permissions, tab);
  const allowedAnyTab =
    currentUser?.role === "admin" ||
    (currentUser?.permissions || []).length > 0;

  useEffect(() => {
    if (!authenticated || !currentUser) return;
    if (!canTab(activeTab)) {
      const fallback = ["dashboard", "treasuries", "customers", "suppliers", "invoices", "purchase-bills", "expenses", "employees", "journal", "reports"].find(
        (t) => canAccess(currentUser.role, currentUser.permissions, t)
      );
      if (fallback) setActiveTab(fallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, currentUser, activeTab]);

  const loadAllData = async () => {
    try {
      const [
        dashRes,
        setRes,
        trRes,
        custRes,
        supRes,
        invRes,
        purRes,
        expRes,
        catRes,
        empRes,
        advRes,
        payRes,
        jeRes,
        attRes,
        accRes,
        custRes2,
        invItemsRes,
        invStkRes,
      ] = await Promise.all([
        fetch("/api/dashboard").then((r) => r.json()),
        fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/treasuries").then((r) => r.json()),
        fetch("/api/customers").then((r) => r.json()),
        fetch("/api/suppliers").then((r) => r.json()),
        fetch("/api/invoices").then((r) => r.json()),
        fetch("/api/purchase-bills").then((r) => r.json()),
        fetch("/api/expenses").then((r) => r.json()),
        fetch("/api/expense-categories").then((r) => r.json()),
        fetch("/api/employees").then((r) => r.json()),
        fetch("/api/advances").then((r) => r.json()),
        fetch("/api/payrolls").then((r) => r.json()),
        fetch("/api/journal-entries").then((r) => r.json()),
        fetch("/api/attendance").then((r) => r.json()),
        fetch("/api/accounts").then((r) => r.json()),
        fetch("/api/custodies").then((r) => r.json()),
        fetch("/api/inventory").then((r) => r.json()),
        fetch("/api/inventory/stocktakes").then((r) => r.json()),
      ]);

      if (dashRes.success) setDashboardData(dashRes.data);
      if (setRes.success) setSettings(setRes.settings);
      if (trRes.success) setTreasuries(trRes.treasuries);
      if (custRes.success) setCustomers(custRes.customers);
      if (supRes.success) setSuppliers(supRes.suppliers);
      if (invRes.success) setInvoices(invRes.invoices);
      if (purRes.success) setPurchaseBills(purRes.bills);
      if (expRes.success) setExpenses(expRes.expenses);
      if (catRes.success) setCategories(catRes.categories);
      if (empRes.success) setEmployees(empRes.employees);
      if (advRes.success) setAdvances(advRes.advances);
      if (payRes.success) setPayrolls(payRes.payrolls);
      if (jeRes.success) setJournalEntries(jeRes.journalEntries);
      if (attRes.success) {
        setAttendance(attRes.records || []);
        setAttendanceDays(attRes.days || []);
      }
      if (accRes.success) setAccounts(accRes.accounts);
      if (custRes2.success) setCustodies(custRes2.custodies);
      if (invItemsRes.success) setInventoryItems(invItemsRes.items || []);
      if (invStkRes.success) setInventoryStocktakes(invStkRes.stocktakes || []);
    } catch (err) {
      console.error("Load Data Error:", err);
    }
  };

  const currencySymbol = settings?.currencySymbol || "ج.م";

  if (authenticated === null) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center" dir="rtl">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <PrintPreviewHost />
      <div className="flex flex-1">
        {/* Sidebar (filtered by the user's permissions) */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          role={currentUser?.role}
          permissions={currentUser?.permissions}
          appName={settings?.appName}
          appTagline={settings?.appTagline}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Header
            companyName={settings?.companyName}
            currencySymbol={currencySymbol}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onRefresh={loadAllData}
            isLoading={isLoading}
            currentUser={currentUser}
            onLogout={handleLogout}
            liveEventCount={liveEventCount}
            canAccessTab={canTab}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
            {authenticated && currentUser && !allowedAnyTab ? (
              <div className="min-h-[50vh] flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-slate-200 p-10">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                  <span className="text-2xl">🔒</span>
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">{t("common.noPermission")}</h2>
                <p className="text-xs text-slate-500 mt-2 max-w-sm leading-6">
                  {t("common.noPermissionBody")}
                </p>
              </div>
            ) : isLoading && !dashboardData ? (
              <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-bold text-slate-600">{t("common.loading")}</p>
              </div>
            ) : (
              <>
                {activeTab === "dashboard" && (
                  <DashboardView
                    data={dashboardData}
                    currencySymbol={currencySymbol}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === "treasuries" && (
                  <TreasuriesView
                    treasuries={treasuries}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "customers" && (
                  <CustomersView
                    customers={customers}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === "suppliers" && (
                  <SuppliersView
                    suppliers={suppliers}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === "invoices" && (
                  <InvoicesView
                    invoices={invoices}
                    customers={customers}
                    treasuries={treasuries}
                    settings={settings}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "purchase-bills" && (
                  <PurchaseBillsView
                    purchaseBills={purchaseBills}
                    suppliers={suppliers}
                    treasuries={treasuries}
                    settings={settings}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "inventory" && (
                  <InventoryView
                    items={inventoryItems}
                    stocktakes={inventoryStocktakes}
                    currencySymbol={currencySymbol}
                    currentUser={currentUser}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "expenses" && (
                  <ExpensesView
                    expenses={expenses}
                    categories={categories}
                    treasuries={treasuries}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                  />
                )}

                {(activeTab === "employees" || activeTab === "employees-attendance") && (
                  <EmployeesView
                    key={activeTab}
                    employees={employees}
                    advances={advances}
                    payrolls={payrolls}
                    treasuries={treasuries}
                    attendance={attendance}
                    attendanceDays={attendanceDays}
                    custodies={custodies}
                    initialSubTab={activeTab === "employees-attendance" ? "attendance" : "directory"}
                    currencySymbol={currencySymbol}
                    settings={settings}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "journal" && (
                  <JournalView
                    journalEntries={journalEntries}
                    accounts={accounts}
                    customers={customers}
                    suppliers={suppliers}
                    treasuries={treasuries}
                    categories={categories}
                    employees={employees}
                    currencySymbol={currencySymbol}
                    onRefresh={loadAllData}
                  />
                )}

                {activeTab === "reports" && (
                  <ReportsView currencySymbol={currencySymbol} />
                )}

                {activeTab === "settings" && (
                  <SettingsView
                    settings={settings}
                    currentUser={currentUser}
                    onRefresh={loadAllData}
                    onSettingsChange={setSettings}
                    onUserChange={setCurrentUser}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
