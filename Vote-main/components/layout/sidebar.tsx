"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BriefcaseBusiness, LayoutDashboard, Menu, ShieldCheck, UserCog, Users, Vote, X } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/admin", label: "لوحة المعلومات" },
  { href: "/admin/elections", label: "الانتخابات" },
  { href: "/admin/users", label: "المستخدمين" },
  { href: "/admin/votes", label: "الأصوات" },
  { href: "/admin/results", label: "النتائج" },
  { href: "/admin/profile", label: "الملف الشخصي" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-blue-800 bg-slate-900/95 backdrop-blur-xl shadow-sm">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="relative flex items-center justify-between gap-3 py-3 md:h-16 md:py-0">
          <Link href="/" className="flex min-w-0 items-center gap-3 text-white md:absolute md:left-4">
  {/* h-10 w-10 fixe la taille à 40px, object-cover empêche la déformation */}
  <img 
    src="/aem.png" 
    alt="Logo" 
    className="h-10 w-10 shrink-0 rounded-full object-cover border border-blue-800" 
  />
  <span className="truncate text-base font-semibold sm:text-lg"> رابطة الطلاب الموريتانيين في المغرب</span>
</Link>

          <nav className="hidden flex-1 justify-center md:flex">
            <div className="flex items-center gap-1 rounded-full border border-blue-800 bg-slate-800/50 p-1">
              {links.map(({ href, label }) => {
                const active = isActive(href);

                return (
                  <Link
                    key={href}
                    href={href}
                    className={`rounded-full px-3 py-2 text-sm font-medium transition sm:px-4 ${
                      active ? "bg-blue-600 text-white shadow-sm" : "text-blue-200 hover:bg-slate-700 hover:text-white"
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </nav>

          <button
            type="button"
            aria-label={isOpen ? "إغلاق القائمة" : "فتح القائمة"}
            onClick={() => setIsOpen((current) => !current)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-800 bg-slate-800 text-blue-300 shadow-sm md:hidden"
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isOpen ? (
          <div className="flex flex-col gap-2 border-t border-blue-800 bg-slate-900 py-3 md:hidden">
            {links.map(({ href, label }) => {
              const active = isActive(href);

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className={`w-full rounded-xl px-3 py-2.5 text-center text-sm font-medium transition ${
                    active ? "bg-blue-600 text-white" : "text-blue-200 hover:bg-slate-800"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    </header>
  );
}