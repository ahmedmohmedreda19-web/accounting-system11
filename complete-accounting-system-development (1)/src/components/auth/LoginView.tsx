"use client";

import React, { useEffect, useState } from "react";
import { LockKeyhole, UserRound, LogIn, ShieldCheck, Eye, EyeOff, Sun, Moon, Languages } from "lucide-react";
import { useAppSettings } from "@/lib/appSettings";

interface LoginViewProps {
  onLogin: (username: string, password: string) => Promise<string | null>;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const { t, lang, theme, toggleLang, toggleTheme } = useAppSettings();
  const [brand, setBrand] = useState<{ name?: string; tagline?: string }>({});

  // اجلب اسم البرنامج المخصص من الإعدادات (متاح قبل تسجيل الدخول)
  useEffect(() => {
    let alive = true;

    // Instant fallback from the last successful settings save.
    try {
      const cached = localStorage.getItem("app_brand");
      if (cached) setBrand(JSON.parse(cached));
    } catch {
      // ignore invalid browser cache
    }

    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (alive && d?.settings) {
          const next = {
            name: d.settings.appName,
            tagline: d.settings.appTagline,
          };
          setBrand(next);
          try {
            localStorage.setItem("app_brand", JSON.stringify(next));
          } catch {
            // optional UI cache only
          }
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const result = await onLogin(username, password);
    if (result) setError(result);
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -right-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -left-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />

      <div className="absolute top-4 inset-x-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
        >
          <Languages className="w-4 h-4" />
          {lang === "ar" ? "EN" : "ع"}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xl shadow-blue-900/40">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-white mt-4">{brand.name?.trim() || t("appName")}</h1>
          <p className="text-sm text-slate-400 mt-1">{brand.tagline?.trim() || t("appTagline")}</p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-7 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-slate-900">{t("login.title")}</h2>
            <p className="text-xs text-slate-500 mt-1">{t("login.subtitle")}</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t("login.username")}</label>
              <div className="relative">
                <UserRound className="absolute top-3 w-4 h-4 text-slate-400 rtl:right-3 ltr:left-3" />
                <input
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={t("login.username")}
                  className="w-full py-3 rtl:pr-10 rtl:pl-3 ltr:pl-10 ltr:pr-3 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t("login.password")}</label>
              <div className="relative">
                <LockKeyhole className="absolute top-3 w-4 h-4 text-slate-400 rtl:right-3 ltr:left-3" />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("login.password")}
                  className="w-full py-3 px-10 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-2.5 p-0.5 text-slate-400 hover:text-slate-700 rtl:left-3 ltr:right-3"
                  aria-label="إظهار كلمة المرور"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-600/20 transition"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? t("login.checking") : t("login.submit")}</span>
            </button>
          </form>

          <div className="mt-6 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-5">
            {t("login.note")}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 mt-5">{t("login.footer")}</p>
      </div>
    </main>
  );
};
