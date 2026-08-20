import { ElectionCard } from "@/components/elections/election-card";
import { Navbar } from "@/components/layout/navbar";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// --- Définition du type pour éviter l'erreur 'any' ---
type ElectionWithLists = {
  id: string;
  title: string;
  description: string;
  status: string;
  start_date: string;
  end_date: string;
  results_visible: boolean;
  created_at: string; // <-- AJOUTÉ ICI
  updated_at: string; // <-- AJOUTÉ ICI
  lists: {
    id: string;
    name: string;
    description: string | null;
    logo_url: string | null;
  }[];
};
// -----------------------------------------------------

export default async function ElectionsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: elections = [] } = await supabase
    .from("elections")
    .select("*, lists(*)")
    .order("start_date", { ascending: false });

  // On caste les données dans notre type complet
  const typedElections = (elections ?? []) as ElectionWithLists[];

  return (
    <div className="min-h-screen bg-slate-900">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* En-tête */}
        <div className="mb-8 text-right">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">الانتخابات</p>
          <h1 className="mt-2 text-4xl font-bold text-white">جميع الانتخابات</h1>
        </div>

        {/* Grille ou empty state */}
        {typedElections.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {/* On utilise typedElections au lieu de elections pour éviter l'erreur de type */}
            {typedElections.map((election) => (
              <ElectionCard
                key={election.id}
                election={election as Parameters<typeof ElectionCard>[0]["election"]}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-800 bg-slate-800/50 py-24 text-center">
            <p className="text-lg font-medium text-white">لا توجد انتخابات متاحة</p>
            <p className="mt-2 text-sm text-blue-300">ستظهر الانتخابات هنا بمجرد إنشائها.</p>
          </div>
        )}
      </main>
    </div>
  );
}