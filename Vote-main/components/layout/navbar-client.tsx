"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, House, Menu, Vote, X } from "lucide-react";
import { useState } from "react";

type SessionUser = {
  userId?: string;
  role?: string;
} | null;

const desktopLinks = [
  { href: "/", label: "الرئيسية", icon: House },
  { href: "/elections", label: "الانتخابات", icon: Vote },
];

export function NavbarClient({ sessionUser }: { sessionUser: SessionUser }) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-blue-800 bg-slate-900/95 backdrop-blur-xl shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 md:justify-center">
<Link href="/" className="flex min-w-0 items-center gap-3 text-white md:absolute md:left-4">
  {/* h-10 w-10 fixe la taille à 40px, object-cover empêche la déformation */}
  <img 
    src="/aem.png" 
    alt="Logo" 
    className="h-10 w-10 shrink-0 rounded-full object-cover border border-blue-800" 
  />
  <span className="truncate text-base font-semibold sm:text-lg"> رابطة الطلاب الموريتانيين في المغرب</span>
</Link>
          <nav className="hidden items-center gap-1 rounded-full border border-blue-800 bg-slate-800/50 p-1 md:flex md:absolute md:left-1/2 md:-translate-x-1/2">
            {desktopLinks.map(({ href, label }) => {
              const active = isActive(href);

              return (
                <Link
                  key={href}
                  href={href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-blue-600 text-white font-semibold"
                      : "text-blue-200 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            {sessionUser && (
              <Link
                href="/profile"
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive("/profile")
                    ? "bg-blue-600 text-white font-semibold"
                    : "text-blue-200 hover:text-white"
                }`}
              >
                الملف الشخصي
              </Link>
            )}
          </nav>



          <button
            type="button"
            aria-label={isMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
            onClick={() => setIsMenuOpen((current) => !current)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-800 bg-slate-800 text-blue-300 shadow-sm md:hidden"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isMenuOpen ? (
          <div className="space-y-2 border-t border-blue-800 bg-slate-900 py-3 md:hidden">
            {desktopLinks.map(({ href, label }) => {
              const active = isActive(href);

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active ? "bg-blue-600 text-white font-semibold" : "text-blue-200 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            {sessionUser && (
              <Link
                href="/profile"
                onClick={() => setIsMenuOpen(false)}
                className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive("/profile") ? "bg-blue-600 text-white font-semibold" : "text-blue-200 hover:text-white"
                }`}
              >
                الملف الشخصي
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
}