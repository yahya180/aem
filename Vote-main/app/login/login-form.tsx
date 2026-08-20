"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { loginUser } from "@/lib/auth/actions";
import {
  loginSchema,
  normalizeWhatsapp,
} from "@/lib/validation";

export default function LoginForm() {
  const [whatsapp_number, setWhatsappNumber] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError(null);
    setLoading(true);

    try {
      const payload = {
        whatsapp_number: normalizeWhatsapp(whatsapp_number),
        password,
      };

      const validation = loginSchema.safeParse(payload);

      if (!validation.success) {
        setError(
          validation.error.issues[0]?.message ??
            "تحقق من بيانات الدخول.",
        );
        setLoading(false);
        return;
      }

      const result = await loginUser(
        validation.data.whatsapp_number,
        validation.data.password,
      );

      if ("error" in result) {
        setError(
          result.error ||
            "خطأ في الخادم أثناء الدخول.",
        );
        setLoading(false);
        return;
      }

      if (!result.success || !result.profile) {
        setError("لم يتم العثور على ملف المستخدم.");
        setLoading(false);
        return;
      }

      /*
       * La redirection est faite UNIQUEMENT ici.
       * loginUser() ne fait plus de redirect().
       *
       * On NE remet PAS loading à false ici volontairement :
       * la page va changer, donc on garde le bouton en
       * état "chargement" jusqu'à la navigation, pour
       * éviter l'effet de flash rapide du bouton.
       */
      const destination =
        result.profile.role === "admin"
          ? "/admin"
          : "/";

      window.location.assign(destination);
    } catch (err) {
      /*
       * Protection défensive : Next.js utilise en interne une
       * exception spéciale pour implémenter redirect(). Si jamais
       * cette exception remonte jusqu'ici (par ex. si un redirect()
       * est appelé quelque part dans la chaîne de la Server Action),
       * elle NE DOIT PAS être traitée comme une vraie erreur.
       * On l'identifie via son "digest" qui commence par "NEXT_REDIRECT".
       */
      const digest = (err as { digest?: string } | null | undefined)
        ?.digest;

      if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
        // C'est une redirection Next.js normale, on ne fait rien
        // (la navigation va se produire toute seule).
        return;
      }

      console.error("Login error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "خطأ في الخادم أثناء الدخول.",
      );
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <Card className="w-full max-w-md p-2 shadow-lg bg-slate-800/50 border border-blue-700 text-white">
        <CardHeader>
          <h1 className="text-3xl font-bold text-white">
            تسجيل الدخول
          </h1>

          <p className="mt-2 text-sm text-blue-200">
          أدخل رقم واتساب الخاص بك لتسجيل الدخول</p>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleLogin}
            className="space-y-5 p-5"
          >
            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">
                رقم الواتساب
              </label>

              <Input
                value={whatsapp_number}
                onChange={(e) =>
                  setWhatsappNumber(e.target.value)
                }
                placeholder="212 أو 222 متبوعًا بالرقم"
                required
                disabled={loading}
                className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-100">
                كلمة السر
              </label>

              <div className="relative">
                <Input
                  type={
                    showPassword ? "text" : "password"
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="كلمة السر الخاصة بك"
                  className="pr-10 bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300 transition-colors hover:text-white disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-400">
                {error}
              </p>
            )}

          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading}>
              {loading
                ? "جارٍ الدخول..."
                : "تسجيل الدخول"}
            </Button>

            <p className="text-center text-sm text-blue-200">
              لست مسجلاً بعد؟{" "}
              <Link
                href="/register"
                className="font-medium text-blue-400 hover:text-blue-300 hover:underline"
              >
                إنشاء حساب
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}