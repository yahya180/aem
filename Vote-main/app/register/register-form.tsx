"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/auth/actions";
import { normalizeWhatsapp, registerSchema } from "@/lib/validation";

export default function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", whatsapp_number: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const payload = {
      full_name: form.full_name,
      whatsapp_number: normalizeWhatsapp(form.whatsapp_number),
      password: form.password,
      confirmPassword: form.confirmPassword,
    };

    const validation = registerSchema.safeParse(payload);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "تحقق من المعلومات المدخلة.");
      return;
    }

    setLoading(true);

    try {
      const result = await registerUser(validation.data.full_name, validation.data.whatsapp_number, validation.data.password);

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      /*
       * On NE remet PAS loading à false ici volontairement :
       * la navigation vers /login va se produire, donc on
       * garde le bouton en état "chargement" jusqu'au
       * changement de page, pour éviter le flash rapide.
       */
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطأ أثناء التسجيل.");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <Card className="w-full max-w-md p-2 shadow-lg bg-slate-800/50 border border-blue-700 text-white">
        <CardHeader>
          <h1 className="text-3xl font-bold text-white">إنشاء حساب</h1>
          <p className="mt-2 text-sm text-blue-200">سجل باستخدام اسمك ورقم الواتساب الخاص بك.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-5 p-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">الاسم الكامل</label>
              <Input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="أوساما محمد لمين"
                required
                disabled={loading}
                className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">رقم الواتساب</label>
              <Input
                value={form.whatsapp_number}
                onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                placeholder="212 أو 222 متبوعًا بالرقم"
                required
                disabled={loading}
                className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">كلمة السر</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="8 أحرف على الأقل"
                  className="pr-10 bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">تأكيد كلمة السر</label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="تأكيد كلمة السر"
                  className="pr-10 bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error ? <p className="text-sm text-red-400">{error}</p> : null}

            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading}>
              {loading ? "جارٍ التسجيل..." : "تسجيل"}
            </Button>

            <p className="text-center text-sm text-blue-200">
              مسجل بالفعل؟{" "}
              <Link href="/login" className="font-medium text-blue-400 hover:text-blue-300 hover:underline">تسجيل الدخول</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}