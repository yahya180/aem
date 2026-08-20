import { Sidebar } from "@/components/layout/sidebar";
import { UserAdmin } from "@/components/admin/user-admin";

export default function AdminUsersPage() {
  return (
    <div className="min-h-screen bg-slate-900">
      <Sidebar />
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 sm:mb-8 text-right">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-blue-400 sm:text-sm">المستخدمين</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">إدارة الحسابات</h1>
        </div>
        <UserAdmin />
      </main>
    </div>
  );
}