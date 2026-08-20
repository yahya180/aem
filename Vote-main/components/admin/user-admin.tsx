"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { deleteUserProfileAdmin, getAllProfilesForAdmin, registerUser, type AdminProfileRow, updateUserProfileAdmin } from "@/lib/auth/actions";
import { normalizeWhatsapp } from "@/lib/validation";
import { formatDate } from "@/lib/utils";

const initialForm = {
  full_name: "",
  whatsapp_number: "",
  password: "",
  role: "user" as "user" | "admin",
  is_active: true,
};

type ProfileRow = AdminProfileRow;

export function UserAdmin() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(initialForm);
  const [editingProfile, setEditingProfile] = useState<ProfileRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfileRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | undefined>(undefined);

  const loadProfiles = async () => {
    setLoading(true);
    const result = await getAllProfilesForAdmin();

    if ("error" in result) {
      setError(result.error);
      setProfiles([]);
      setLoading(false);
      return;
    }

    setProfiles(result.profiles);
    setError(undefined);
    setLoading(false);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProfiles();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);

    const phone = normalizeWhatsapp(form.whatsapp_number);

    try {
      const result = await registerUser(
        form.full_name,
        phone,
        form.password,
        form.role,
        form.is_active,
      );

      if (result.error) {
        throw new Error(result.error);
      }

      setForm(initialForm);
      await loadProfiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطأ أثناء إنشاء الحساب.");
    }
  };

  const openEditForm = (profile: ProfileRow) => {
    setEditingProfile(profile);
    setForm({
      full_name: profile.full_name,
      whatsapp_number: profile.whatsapp_number,
      password: "",
      role: profile.role,
      is_active: profile.is_active,
    });
    setError(undefined);
  };

  const closeEditForm = () => {
    setEditingProfile(null);
    setForm(initialForm);
    setError(undefined);
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!editingProfile) {
      return;
    }

    setIsSaving(true);
    setError(undefined);

    const normalizedPhone = normalizeWhatsapp(form.whatsapp_number);

    if (!normalizedPhone) {
      setError("رقم الواتساب غير صالح.");
      setIsSaving(false);
      return;
    }

    const result = await updateUserProfileAdmin(editingProfile.id, {
      full_name: form.full_name.trim(),
      whatsapp_number: normalizedPhone,
      role: form.role,
      is_active: form.is_active,
    });

    setIsSaving(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    closeEditForm();
    await loadProfiles();
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setIsDeletingId(deleteTarget.id);
    setError(undefined);

    const result = await deleteUserProfileAdmin(deleteTarget.id);

    setIsDeletingId(undefined);
    setDeleteTarget(null);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    await loadProfiles();
  };

  if (loading) {
    return <div className="rounded-xl border border-blue-800 bg-slate-800/50 p-6 text-sm text-blue-200">جارٍ تحميل المستخدمين…</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="bg-slate-800/50 border-blue-800 text-white">
        <CardHeader>
          <h2 className="text-xl font-semibold text-white">إضافة مستخدم</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2 text-right">
            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">الاسم الكامل</label>
              <Input className="bg-slate-900/50 border-blue-600 text-white" value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">رقم الواتساب</label>
              <Input className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" value={form.whatsapp_number} onChange={(event) => setForm({ ...form, whatsapp_number: event.target.value })} placeholder="+2126XXXXXXXX" required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">كلمة السر</label>
              <Input className="bg-slate-900/50 border-blue-600 text-white" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">الدور</label>
              <Select className="bg-slate-900/50 border-blue-600 text-white" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as "user" | "admin" })}>
                <option value="user" className="bg-slate-800">مستخدم</option>
                <option value="admin" className="bg-slate-800">مسؤول</option>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-blue-100">الحالة</label>
              <Select className="bg-slate-900/50 border-blue-600 text-white" value={String(form.is_active)} onChange={(event) => setForm({ ...form, is_active: event.target.value === "true" })}>
                <option value="true" className="bg-slate-800">نشط</option>
                <option value="false" className="bg-slate-800">غير نشط</option>
              </Select>
            </div>

            {error ? <div className="md:col-span-2 text-sm text-red-400">{error}</div> : null}

            <div className="md:col-span-2">
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 md:w-auto">إضافة مستخدم</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/50 border-blue-800 text-white">
        <CardHeader>
          <h2 className="text-xl font-semibold text-white">المستخدمون</h2>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[920px]">
              <TableHeader>
                <TableRow className="border-blue-800 hover:bg-slate-800/50">
                  <TableHead className="text-blue-300">الاسم الكامل</TableHead>
                  <TableHead className="text-blue-300">واتساب</TableHead>
                  <TableHead className="text-blue-300">الدور</TableHead>
                  <TableHead className="text-blue-300">الحالة</TableHead>
                  <TableHead className="text-blue-300">تاريخ الإنشاء</TableHead>
                  <TableHead className="text-blue-300">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.length === 0 ? (
                  <TableRow className="border-blue-800">
                    <TableCell colSpan={6} className="py-8 text-center text-blue-400">
                      لا يوجد مستخدمون مسجلون.
                    </TableCell>
                  </TableRow>
                ) : (
                  profiles.map((profile) => (
                    <TableRow key={profile.id} className="border-blue-800 hover:bg-slate-800/50">
                      <TableCell className="text-white">{profile.full_name}</TableCell>
                      <TableCell className="text-white">{profile.whatsapp_number}</TableCell>
                      <TableCell>
                        <Badge className={profile.role === "admin" ? "bg-blue-900/50 text-blue-300" : "bg-slate-700 text-blue-200"}>
                          {profile.role === "admin" ? "مسؤول" : "مستخدم"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={profile.is_active ? "bg-emerald-900/50 text-emerald-300" : "bg-slate-700 text-slate-300"}>
                          {profile.is_active ? "نشط" : "غير نشط"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-blue-200">{formatDate(profile.created_at)}</TableCell>
                      <TableCell>
                        <div className="flex flex-row items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditForm(profile)}
                            className="min-w-0 flex-1 border-blue-600 text-blue-300 hover:bg-blue-900/50 px-2 py-1.5 text-[11px] sm:text-sm"
                          >
                            تعديل
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTarget(profile)}
                            disabled={isDeletingId === profile.id}
                            className="min-w-0 flex-1 px-2 py-1.5 text-[11px] sm:text-sm"
                          >
                            {isDeletingId === profile.id ? "جارٍ الحذف..." : "حذف"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Modal open={Boolean(editingProfile)} onClose={closeEditForm} title="تعديل المستخدم">
        <form onSubmit={handleUpdate} className="space-y-4 text-right">
          <div className="space-y-2">
            <label className="text-sm font-medium text-blue-100">الاسم الكامل</label>
            <Input
              className="bg-slate-900/50 border-blue-600 text-white"
              value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-blue-100">رقم الواتساب</label>
            <Input
              className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
              value={form.whatsapp_number}
              onChange={(event) => setForm({ ...form, whatsapp_number: event.target.value })}
              placeholder="+2126XXXXXXXX"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">الدور</label>
              <Select
                className="bg-slate-900/50 border-blue-600 text-white"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as "user" | "admin" })}
              >
                <option value="user" className="bg-slate-800">مستخدم</option>
                <option value="admin" className="bg-slate-800">مسؤول</option>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">الحالة</label>
              <Select className="bg-slate-900/50 border-blue-600 text-white" value={String(form.is_active)} onChange={(event) => setForm({ ...form, is_active: event.target.value === "true" })}>
                <option value="true" className="bg-slate-800">نشط</option>
                <option value="false" className="bg-slate-800">غير نشط</option>
              </Select>
            </div>
          </div>

          {error ? <div className="text-sm text-red-400">{error}</div> : null}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="border-blue-600 text-blue-300 hover:bg-blue-900/50" onClick={closeEditForm}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
              {isSaving ? "جارٍ الحفظ..." : "حفظ"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="حذف المستخدم"
        description={`هل تريد حقاً حذف ${deleteTarget?.full_name ?? "هذا المستخدم"}؟ هذا الإجراء لا يمكن التراجع عنه.`}
      />
    </div>
  );
}