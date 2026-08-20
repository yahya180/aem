import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getSessionUser } from "@/lib/auth/actions";
import { getCurrentProfile } from "@/lib/auth/session";
import { formatDate } from "@/lib/utils";
import { LogoutButton } from "./logout-button";

// --- Type pour éviter l'erreur 'any' ---
type VoteWithList = {
  id: string;
  created_at: string;
  lists: { name: string | null } | null;
};
// -------------------------------------

export default async function ProfilePage() {
  const sessionUser = await getSessionUser();

  if (!sessionUser?.userId) {
    redirect("/login");
  }

  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  // ✅ Service role client pour bypasser la RLS
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: votes = [], error: votesError } = await supabaseAdmin
    .from("votes")
    .select("*, lists(name)")
    .eq("user_id", sessionUser.userId)
    .order("created_at", { ascending: false });

  if (votesError) {
    console.error("Erreur récupération historique votes:", votesError);
  }

  // On caste les votes dans notre type propre
  const typedVotes = (votes ?? []) as VoteWithList[];

  return (
    <div className="flex min-h-screen flex-col bg-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 text-right">
          <h1 className="text-lg font-bold uppercase tracking-widest text-blue-400">
            الملف الشخصي
          </h1>
          <p className="mt-1 text-sm text-blue-300">
            اطلع على معلوماتك وسجل تصويتاتك.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          {/* Informations du profil */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold text-white">
                المعلومات
              </h2>
            </CardHeader>

            <CardContent className="space-y-5 text-right">
              <div>
                <p className="text-sm text-blue-300">الاسم الكامل</p>
                <p className="font-medium text-white">
                  {profile.full_name}
                </p>
              </div>

              <div>
                <p className="text-sm text-blue-300">رقم الواتساب</p>
                <p className="font-medium text-white">
                  {profile.whatsapp_number}
                </p>
              </div>

              <div>
                <p className="text-sm text-blue-300">تاريخ التسجيل</p>
                <p className="font-medium text-white">
                  {profile.created_at ? formatDate(profile.created_at) : "-"}
                </p>
              </div>

              <div>
                <p className="text-sm text-blue-300">حالة الحساب</p>
                <p
                  className={`font-medium ${
                    profile.is_active ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {profile.is_active ? "نشط" : "معطل"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Historique des votes */}
          <Card>
            <CardHeader className="text-right">
              <h2 className="text-xl font-semibold text-white">
                سجل التصويت
              </h2>
              <p className="text-sm text-blue-300">
                تصويتاتك المسجلة على المنصة.
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              {typedVotes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-blue-800 bg-slate-800/50 p-6 text-center">
                  <p className="text-sm text-blue-300">
                    لا توجد تصويتات مسجلة حتى الآن.
                  </p>
                </div>
              ) : (
                typedVotes.map((vote) => (
                  <div
                    key={vote.id}
                    className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 transition-shadow hover:shadow-sm text-right"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-medium text-white">
                          {vote.lists?.name ?? "القائمة"}
                        </p>
                        <p className="mt-1 text-sm text-blue-200">
                          تاريخ التصويت:{" "}
                          {vote.created_at ? formatDate(vote.created_at) : "-"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-green-900/50 px-3 py-1 text-xs font-medium text-green-400">
                        ✓ تم التسجيل
                      </span>
                    </div>

                    <div className="mt-3 border-t border-slate-700 pt-3">
                      <p className="text-xs text-blue-300">
                        لقد صوتت بالفعل في هذه الانتخابات.
                      </p>
                    </div>
                  </div>
                ))
              )}

              {/* Déconnexion */}
              <div className="flex justify-start pt-4">
                <LogoutButton />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}