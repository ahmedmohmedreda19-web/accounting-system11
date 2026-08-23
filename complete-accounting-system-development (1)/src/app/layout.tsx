import type { Metadata } from "next";
import "./globals.css";
import { AppSettingsProvider } from "@/lib/appSettings";

export const metadata: Metadata = {
  title: "المحاسب الذكي — نظام الحسابات المتكامل",
  description:
    "نظام محاسبي متكامل لإدارة العملاء والموردين والتكاليف والمصاريف والخزينة والموظفين والتقارير المالية",
};

const noFlashScript = `
(function(){
  try {
    var t = localStorage.getItem('app_theme');
    var l = localStorage.getItem('app_lang') || 'ar';
    if (t === 'dark') document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('lang', l);
    document.documentElement.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800;900&family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="antialiased selection:bg-blue-500 selection:text-white">
        <AppSettingsProvider>{children}</AppSettingsProvider>
      </body>
    </html>
  );
}
