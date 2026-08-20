import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@supabase/supabase-js";
import { ArrowRight, CheckCircle2, BarChart2, Vote, Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ElectionCard } from "@/components/elections/election-card";
import { Navbar } from "@/components/layout/navbar";
import { getCurrentProfile } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function Home() {
  const profile = await getCurrentProfile();

  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/admin");

  const supabase = await createServerSupabaseClient();
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
   
  const { data: elections = [] } = await supabase
    .from("elections")
    .select("*, lists(*)")
    .order("start_date", { ascending: false });

  // ✅ Service role pour bypasser la RLS
  const { count: totalVotes } = await supabaseAdmin
    .from("votes")
    .select("*", { count: "exact", head: true });

  const openElections = (elections ?? []).filter((e) => e.status === "active");
  const upcomingElections = (elections ?? []).filter((e) => e.status === "upcoming");
  const finishedElections = (elections ?? []).filter((e) => e.status === "finished");

  return (
    // Changement ici : bg-slate-50 -> bg-slate-900 (fond sombre)
    <div className="flex min-h-screen flex-col bg-slate-900 text-right">
      <Navbar />

      <main className="mx-auto flex-1 max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-[32px] bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 px-6 py-12 text-white shadow-xl sm:px-10 lg:px-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">

            {/* Texte de bienvenue */}
            <div className="text-right">
              <Badge className="mb-4 border-white/20 bg-white/10 text-white">
                منصة تصويت آمنة
              </Badge>
              <h1 className="max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">
اضغط على الانتخابات وصوّت بسهولة وسرعة وثقة تامة</h1>
              <p className="mt-4 max-w-xl text-base text-blue-100 sm:text-lg">
              </p>
            </div>

            {/* Carte des statistiques */}
            <Card className="border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
              <CardContent className="space-y-4 p-0">

                <div className="flex items-center gap-3 justify-end text-right">
                  <div>
                    <p className="text-sm text-blue-100">الانتخابات النشطة</p>
                    <p className="text-2xl font-bold">{openElections.length}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2">
                    <Vote className="h-5 w-5" />
                  </div>
                </div>

                <div className="flex items-center gap-3 justify-end text-right">
                  <div>
                    <p className="text-sm text-blue-100">الأصوات المسجلة</p>
                    <p className="text-2xl font-bold">{totalVotes ?? 0}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2">
                    <BarChart2 className="h-5 w-5" />
                  </div>
                </div>

                <div className="flex items-center gap-3 justify-end text-right">
                  <div>
                    <p className="text-sm text-blue-100">الانتخابات المنتهية</p>
                    <p className="text-2xl font-bold">{finishedElections.length}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2">
                    <Flag className="h-5 w-5" />
                  </div>
                </div>

              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}