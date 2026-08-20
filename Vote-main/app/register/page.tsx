import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/session";
import RegisterForm from "./register-form";

export default async function RegisterPage() {
  const profile = await getCurrentProfile();

  if (profile) {
    redirect(profile.role === "admin" ? "/admin" : "/");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4">
      {/* Titre ajouté ici */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-white">
          الإنتخابات السنوية لرابطة
        </h1>
        <h2 className="mt-2 text-lg text-blue-300">
          الطلاب الموريتانيين في المغرب - الرباط
        </h2>
      </div>
      
      <RegisterForm />
    </div>
  );
}