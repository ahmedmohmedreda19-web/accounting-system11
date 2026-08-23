"use client";

import { confirmDialog, showAlert } from "@/components/ui/confirm";

import React, { useState, useEffect } from "react";
import { Settings, Building2, CheckCircle2, Save, RefreshCw, UserCog, UserPlus, Trash2, X, KeyRound, ShieldCheck } from "lucide-react";
import { SECTION_PERMISSIONS } from "@/lib/permissions";

interface SettingsViewProps {
  settings: any;
  currentUser: { id: number; username: string; fullName: string; role: string } | null;
  onRefresh: () => void;
  onSettingsChange: (settings: any) => void;
  onUserChange: (user: { id: number; username: string; fullName: string; role: string }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  currentUser,
  onRefresh,
  onSettingsChange,
  onUserChange,
}) => {
  const [companyName, setCompanyName] = useState(settings?.companyName || "");
  const [companyAddress, setCompanyAddress] = useState(settings?.companyAddress || "");
  const [companyPhone, setCompanyPhone] = useState(settings?.companyPhone || "");
  const [companyEmail, setCompanyEmail] = useState(settings?.companyEmail || "");
  const [taxNumber, setTaxNumber] = useState(settings?.taxNumber || "");
  const [commercialRegister, setCommercialRegister] = useState(settings?.commercialRegister || "");
  const [currencySymbol, setCurrencySymbol] = useState(settings?.currencySymbol || "ج.م");
  const [appName, setAppName] = useState(settings?.appName || "المُحاسِب الذكي");
  const [appTagline, setAppTagline] = useState(settings?.appTagline || "البرنامج المالي المتكامل");
  const [defaultVatRate, setDefaultVatRate] = useState(settings?.defaultVatRate || "14.00");
  const [defaultDailyHours, setDefaultDailyHours] = useState(settings?.defaultDailyHours || "9.00");
  const [defaultWorkDaysPerMonth, setDefaultWorkDaysPerMonth] = useState(
    String(settings?.defaultWorkDaysPerMonth ?? 30)
  );
  const [defaultOvertimeMultiplier, setDefaultOvertimeMultiplier] = useState(
    settings?.defaultOvertimeMultiplier || "1.50"
  );

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [settingsDirty, setSettingsDirty] = useState(false);

  const [profileUsername, setProfileUsername] = useState(currentUser?.username || "");
  const [profileFullName, setProfileFullName] = useState(currentUser?.fullName || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [users, setUsers] = useState<any[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userUsername, setUserUsername] = useState("");
  const [userFullName, setUserFullName] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState("user");
  const [userTitle, setUserTitle] = useState("");
  const [userPermissions, setUserPermissions] = useState<string[]>(["dashboard"]);
  const [userActive, setUserActive] = useState(true);
  const [userError, setUserError] = useState("");

  const togglePermission = (key: string) => {
    setUserPermissions((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  useEffect(() => {
    // Background synchronization runs every few seconds. Never overwrite the
    // fields while the administrator is typing unsaved changes.
    if (settings && !settingsDirty) {
      setCompanyName(settings.companyName || "");
      setCompanyAddress(settings.companyAddress || "");
      setCompanyPhone(settings.companyPhone || "");
      setCompanyEmail(settings.companyEmail || "");
      setTaxNumber(settings.taxNumber || "");
      setCommercialRegister(settings.commercialRegister || "");
      setCurrencySymbol(settings.currencySymbol || "ج.م");
      setAppName(settings.appName || "المُحاسِب الذكي");
      setAppTagline(settings.appTagline ?? "");
      setDefaultVatRate(settings.defaultVatRate || "14.00");
      setDefaultDailyHours(settings.defaultDailyHours || "9.00");
      setDefaultWorkDaysPerMonth(String(settings.defaultWorkDaysPerMonth ?? 30));
      setDefaultOvertimeMultiplier(settings.defaultOvertimeMultiplier || "1.50");
    }
  }, [settings, settingsDirty]);

  useEffect(() => {
    setProfileUsername(currentUser?.username || "");
    setProfileFullName(currentUser?.fullName || "");
    if (currentUser?.role === "admin") loadUsers();
  }, [currentUser]);

  const loadUsers = async () => {
    const res = await fetch("/api/users");
    const data = await res.json();
    if (data.success) setUsers(data.users);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileMessage("");
    const res = await fetch("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: profileUsername,
        fullName: profileFullName,
        currentPassword,
        newPassword,
      }),
    });
    const data = await res.json();
    if (data.success) {
      onUserChange(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setProfileMessage("تم تحديث بيانات حسابك بنجاح");
    } else {
      setProfileError(data.error || "تعذر تحديث الحساب");
    }
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserUsername("");
    setUserFullName("");
    setUserPassword("");
    setUserRole("user");
    setUserTitle("");
    setUserPermissions(["dashboard"]);
    setUserActive(true);
    setUserError("");
    setShowUserModal(true);
  };

  const openEditUser = (user: any) => {
    setEditingUser(user);
    setUserUsername(user.username);
    setUserFullName(user.fullName);
    setUserPassword("");
    setUserRole(user.role);
    setUserTitle(user.title || "");
    setUserPermissions(user.role === "admin" ? [] : user.permissions || []);
    setUserActive(user.isActive);
    setUserError("");
    setShowUserModal(true);
  };

  const handleUserSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError("");
    const endpoint = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
    const res = await fetch(endpoint, {
      method: editingUser ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: userUsername,
        fullName: userFullName,
        password: userPassword,
        role: userRole,
        title: userTitle,
        permissions: userRole === "admin" ? [] : userPermissions,
        isActive: userActive,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setShowUserModal(false);
      loadUsers();
      if (editingUser?.id === currentUser?.id) onUserChange(data.user);
    } else {
      setUserError(data.error || "تعذر حفظ المستخدم");
    }
  };

  const handleDeleteUser = async (user: any) => {
    if (!await confirmDialog(`هل أنت متأكد من حذف المستخدم «${user.username}»؟`)) return;
    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) loadUsers();
    else await showAlert(data.error || "تعذر حذف المستخدم");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setSettingsError("");

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
        cache: "no-store",
        body: JSON.stringify({
          companyName,
          companyAddress,
          companyPhone,
          companyEmail,
          taxNumber,
          commercialRegister,
          currencySymbol,
          defaultVatRate,
          appName,
          appTagline,
          defaultDailyHours,
          defaultWorkDaysPerMonth,
          defaultOvertimeMultiplier,
        }),
      });
      const data = await res.json();
      if (data.success && data.settings) {
        // Update the parent immediately: no page reload and no 6-second wait.
        onSettingsChange(data.settings);
        setAppName(data.settings.appName || appName);
        setAppTagline(data.settings.appTagline ?? appTagline);
        setSettingsDirty(false);
        setSuccessMsg(
          data.message || `تم حفظ الاسم الجديد «${data.settings.appName}» وظهر في القائمة الجانبية`
        );

        // Also persist a local brand fallback for the login screen.
        try {
          localStorage.setItem(
            "app_brand",
            JSON.stringify({
              name: data.settings.appName,
              tagline: data.settings.appTagline,
            })
          );
        } catch {
          // localStorage is only an optional UI cache.
        }

        onRefresh();
      } else {
        setSettingsError(data.error || data.details || "تعذر حفظ اسم البرنامج");
      }
    } catch (err: any) {
      console.error(err);
      setSettingsError(err?.message || "حدث خطأ أثناء حفظ إعدادات البرنامج");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" />
            <span>إعدادات الشركة والمنظومة المحاسبية</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            بيانات المنشأة، الرقم الضريبي، العملة، والنسب الضريبية الافتراضية
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {settingsError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-2xl flex items-center gap-2">
          <X className="w-5 h-5 shrink-0" />
          <span>{settingsError}</span>
        </div>
      )}

      {/* Settings Form */}
      <form
        onSubmit={handleSubmit}
        onChange={() => {
          setSettingsDirty(true);
          setSuccessMsg("");
          setSettingsError("");
        }}
        className={`bg-white p-6 rounded-2xl border shadow-xs space-y-4 text-xs transition ${
          settingsDirty ? "border-amber-300 ring-2 ring-amber-100" : "border-slate-200/80"
        }`}
      >
          <div className="border-b pb-3 mb-2 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">بيانات الشركة وإعدادات العمل</h3>
              <p className="text-[11px] text-slate-500">يمكنك تعديل ساعات العمل الافتراضية وأيام الشهر ومعامل الإضافي</p>
            </div>
          </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="col-span-2 bg-blue-50 border border-blue-100 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-blue-900 block mb-1">اسم البرنامج (يظهر بالقائمة الجانبية) *</label>
              <input
                type="text"
                required
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="مثال: نظام الرواد المحاسبي"
                className="w-full p-2.5 rounded-xl border border-blue-200 font-bold outline-none"
              />
            </div>
            <div>
              <label className="font-bold text-blue-900 block mb-1">الوصف تحت الاسم</label>
              <input
                type="text"
                value={appTagline}
                onChange={(e) => setAppTagline(e.target.value)}
                placeholder="البرنامج المالي المتكامل"
                className="w-full p-2.5 rounded-xl border border-blue-200 outline-none"
              />
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label className="font-bold text-slate-700 block mb-1">اسم الشركة / المؤسسة *</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">الرقم الضريبي للشركة *</label>
            <input
              type="text"
              required
              value={taxNumber}
              onChange={(e) => setTaxNumber(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">السجل التجاري</label>
            <input
              type="text"
              value={commercialRegister}
              onChange={(e) => setCommercialRegister(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">رمز العملة (مثل: ج.م / ر.س / $)</label>
            <input
              type="text"
              required
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">نسبة ضريبة القيمة المضافة الافتراضية (%)</label>
            <input
              type="number"
              step="0.01"
              required
              value={defaultVatRate}
              onChange={(e) => setDefaultVatRate(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">ساعات العمل الافتراضية / اليوم</label>
            <input
              type="number"
              step="0.5"
              min="1"
              required
              value={defaultDailyHours}
              onChange={(e) => setDefaultDailyHours(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">أيام العمل الافتراضية / الشهر</label>
            <input
              type="number"
              min="1"
              max="31"
              required
              value={defaultWorkDaysPerMonth}
              onChange={(e) => setDefaultWorkDaysPerMonth(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">معامل الساعة الإضافية الافتراضي</label>
            <input
              type="number"
              step="0.1"
              min="1"
              required
              value={defaultOvertimeMultiplier}
              onChange={(e) => setDefaultOvertimeMultiplier(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">رقم الهاتف الرسمي</label>
            <input
              type="text"
              value={companyPhone}
              onChange={(e) => setCompanyPhone(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 outline-none dir-ltr text-right"
            />
          </div>

          <div className="col-span-2">
            <label className="font-bold text-slate-700 block mb-1">البريد الإلكتروني الرسمي</label>
            <input
              type="email"
              value={companyEmail}
              onChange={(e) => setCompanyEmail(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 outline-none dir-ltr text-right"
            />
          </div>

          <div className="col-span-2">
            <label className="font-bold text-slate-700 block mb-1">عنوان المراسلات والمقر</label>
            <input
              type="text"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 outline-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t flex items-center justify-between gap-3">
          <span className={`text-[11px] font-bold ${settingsDirty ? "text-amber-700" : "text-slate-400"}`}>
            {settingsDirty
              ? "لديك تعديلات غير محفوظة — اضغط حفظ التغييرات"
              : `الاسم الحالي: ${settings?.appName || appName}`}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "جاري الحفظ..." : "حفظ التغييرات"}</span>
          </button>
        </div>
       </form>

      {/* My Account */}
      <form onSubmit={handleProfileSave} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 text-xs">
        <div className="border-b pb-3 mb-2 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm">حسابي وتغيير كلمة المرور</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">يتطلب التعديل إدخال كلمة المرور الحالية للتحقق</p>
          </div>
        </div>
        {profileError && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold">{profileError}</div>}
        {profileMessage && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl font-bold">{profileMessage}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-bold text-slate-700 block mb-1">اسم المستخدم *</label>
            <input required value={profileUsername} onChange={(e) => setProfileUsername(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">الاسم الظاهر *</label>
            <input required value={profileFullName} onChange={(e) => setProfileFullName(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">كلمة المرور الحالية *</label>
            <input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">كلمة المرور الجديدة (اختياري، 6 أحرف)</label>
            <input type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl transition">
            <Save className="w-4 h-4" /> حفظ بيانات حسابي
          </button>
        </div>
      </form>

      {/* Admin Users */}
      {currentUser?.role === "admin" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">إدارة مستخدمي النظام</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">أضف حساباً مستقلاً لكل موظف أو محاسب</p>
              </div>
            </div>
            <button onClick={openAddUser} className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs">
              <UserPlus className="w-4 h-4" /> إضافة مستخدم
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="p-3.5">اسم المستخدم</th><th className="p-3.5">الاسم الظاهر</th><th className="p-3.5">المسمّى</th><th className="p-3.5">الصلاحية</th><th className="p-3.5">الصلاحيات (الأقسام)</th><th className="p-3.5">الحالة</th><th className="p-3.5 text-center">الإجراءات</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5 font-mono font-bold text-blue-700">@{user.username}</td>
                    <td className="p-3.5 font-bold text-slate-900">{user.fullName}</td>
                    <td className="p-3.5 font-semibold text-slate-800">{user.title || "—"}</td>
                    <td className="p-3.5"><span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold">{user.role === "admin" ? "مدير النظام" : "مستخدم"}</span></td>
                    <td className="p-3.5">
                      {user.role === "admin" ? (
                        <span className="text-emerald-700 font-bold">جميع الأقسام</span>
                      ) : (
                        <span className="text-slate-600 font-bold">
                          {(user.permissions || []).length === 0
                            ? "لا توجد صلاحيات"
                            : `${(user.permissions || []).length} من ${SECTION_PERMISSIONS.length} أقسام`}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5"><span className={`px-2 py-1 rounded-full font-bold ${user.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{user.isActive ? "نشط" : "معطل"}</span></td>
                    <td className="p-3.5 text-center"><div className="flex justify-center gap-2">
                      <button onClick={() => openEditUser(user)} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">تعديل</button>
                      {user.id !== currentUser.id && <button onClick={() => handleDeleteUser(user)} className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full my-auto flex flex-col max-h-[92vh] min-h-0">
            <div className="flex items-center justify-between border-b pb-3 mb-4 px-6 pt-5 shrink-0"><h3 className="font-extrabold text-slate-900">{editingUser ? "تعديل مستخدم" : "إضافة مستخدم جديد"}</h3><button onClick={() => setShowUserModal(false)} className="text-slate-400"><X className="w-5 h-5" /></button></div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-5 min-h-0">
              {userError && <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">{userError}</div>}
              <form onSubmit={handleUserSave} className="space-y-3 text-xs">
                <div><label className="font-bold text-slate-700 block mb-1">اسم المستخدم (للتسجيل) *</label><input required minLength={3} value={userUsername} onChange={(e) => setUserUsername(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-mono outline-none" /></div>
                <div><label className="font-bold text-slate-700 block mb-1">الاسم الظاهر *</label><input required value={userFullName} onChange={(e) => setUserFullName(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" /></div>
                <div><label className="font-bold text-slate-700 block mb-1">المسمّى (أنت الذي تحدده) *</label><input required value={userTitle} onChange={(e) => setUserTitle(e.target.value)} placeholder="مثال: محاسب أول / أمين خزينة / محصل مبيعات" className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" /></div>
                <div><label className="font-bold text-slate-700 block mb-1">كلمة المرور {editingUser ? "الجديدة (اختياري)" : "*"}</label><input required={!editingUser} minLength={6} type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 outline-none" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">نوع الحساب</label>
                    <select value={userRole} onChange={(e) => setUserRole(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-300 font-bold outline-none">
                      <option value="user">مستخدم (بصلاحيات محددة)</option>
                      <option value="admin">مدير النظام (كل الصلاحيات)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 mt-6 font-bold text-slate-700"><input type="checkbox" checked={userActive} onChange={(e) => setUserActive(e.target.checked)} /> حساب نشط</label>
                </div>

                {/* الصلاحيات */}
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/60">
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span className="font-extrabold text-slate-800 text-[11px]">الصلاحيات — الأقسام المسموح بها لهذا المستخدم</span>
                  </div>
                  {userRole === "admin" ? (
                    <p className="text-[11px] text-slate-500">مدير النظام يملك الوصول الكامل لجميع الأقسام تلقائياً.</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {SECTION_PERMISSIONS.map((sec) => {
                          const checked = userPermissions.includes(sec.key);
                          return (
                            <label
                              key={sec.key}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition ${
                                checked ? "bg-blue-50 border-blue-300" : "bg-white border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              <input type="checkbox" checked={checked} onChange={() => togglePermission(sec.key)} className="accent-blue-600" />
                              <span className={`font-bold ${checked ? "text-blue-800" : "text-slate-600"}`}>{sec.label}</span>
                            </label>
                          );
                        })}
                      </div>
                      <div className="flex gap-2 mt-2">
                        <button type="button" onClick={() => setUserPermissions(SECTION_PERMISSIONS.map((s) => s.key))} className="text-[11px] font-bold text-blue-700 hover:underline">تحديد الكل</button>
                        <button type="button" onClick={() => setUserPermissions([])} className="text-[11px] font-bold text-slate-500 hover:underline">إلغاء الكل</button>
                        <span className="mr-auto text-[11px] font-bold text-slate-500">{userPermissions.length} / {SECTION_PERMISSIONS.length}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="pt-1 flex gap-2">
                  <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl">حفظ المستخدم</button>
                  <button type="button" onClick={() => setShowUserModal(false)} className="px-4 bg-slate-100 text-slate-600 font-bold rounded-xl">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
 };
