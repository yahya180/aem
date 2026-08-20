import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getSessionUser } from "@/lib/auth/actions";
import { getCurrentProfile } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { LogoutButton } from "./logout-button";
import { requireAdmin } from "@/lib/auth/admin";

export default async function AdminProfilePage() {
  await requireAdmin();

  const sessionUser = await getSessionUser();

  if (!sessionUser?.userId) {
    redirect("/login");
  }

  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <Sidebar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 text-right">
          <h1 className="text-lg font-bold tracking-widest text-blue-400 uppercase">الملف الشخصي</h1>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="bg-slate-800/50 border border-blue-800 text-white">
            <CardHeader>
              <h2 className="text-xl font-semibold text-white">المعلومات</h2>
            </CardHeader>
            <CardContent className="space-y-4 text-right">
              <div>
                <p className="text-sm text-blue-300">الاسم الكامل</p>
                <p className="font-medium text-white">{profile?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-blue-300">البريد الإلكتروني</p>
                <p className="font-medium text-white">{profile?.email || "غير متاح"}</p>
              </div>
              <div>
                <p className="text-sm text-blue-300">الدور</p>
                <p className="font-medium text-white">مسؤول</p>
              </div>
              <div>
                <p className="text-sm text-blue-300">تاريخ التسجيل</p>
                <p className="font-medium text-white">{profile?.created_at ? formatDate(profile.created_at) : "-"}</p>
              </div>
              <div>
                <p className="text-sm text-blue-300">حالة الحساب</p>
                <p className="font-medium text-white">{profile?.is_active ? "نشط" : "معطل"}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border border-blue-800 text-white">
            <CardHeader>
              <h2 className="text-xl font-semibold text-white">الصلاحيات</h2>
            </CardHeader>
            <CardContent className="space-y-4 text-right">
              <p className="text-sm text-blue-200">لديك صلاحية الوصول إلى جميع أدوات إدارة رابطة.</p>
              <div className="mt-6 space-y-2 text-sm text-blue-200">
                <p>✓ إدارة الانتخابات</p>
                <p>✓ إدارة المستخدمين</p>
                <p>✓ مراجعة الأصوات</p>
                <p>✓ عرض النتائج</p>
              </div>
              <div className="mt-6 flex justify-start pt-4">
                <LogoutButton />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}