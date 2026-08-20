import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export default async function AdminVotesPage() {
  await requireAdmin();

  const supabase = createAdminSupabaseClient();

  const { data: votes = [] } = await supabase
    .from("votes")
    .select(
      "id, created_at, election_id, list_id, user_id, elections(title), lists(name), profiles(full_name)"
    )
    .order("created_at", { ascending: false });

  type Vote = {
    id: string;
    created_at: string;
    election_id: string | null;
    list_id: string | null;
    user_id: string | null;
    elections?: { title?: string }[] | null;
    lists?: { name?: string }[] | null;
    profiles?: { full_name?: string }[] | null;
  };

  const voteRows = (votes ?? []).map((vote: Vote) => ({
    id: vote.id,
    election_id: vote.election_id,
    list_id: vote.list_id,
    election_title: vote.elections?.[0]?.title ?? "-",
    list_name: vote.lists?.[0]?.name ?? "-",
    user_name: vote.profiles?.[0]?.full_name ?? vote.user_id ?? "-",
    created_at: vote.created_at,
  }));

  return (
    <div className="min-h-screen bg-slate-900">
      <Sidebar />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* En-tête */}
        <div className="mb-6 sm:mb-8 text-right">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-blue-400 sm:text-sm">
            الإدارة
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            الأصوات
          </h1>
        </div>

        {/* Tableau des votes */}
        <Card className="bg-slate-800/50 border border-blue-800 text-white">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="min-w-full text-right text-sm">
                <thead className="bg-slate-900/50 text-blue-300">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                      الانتخابات
                    </th>

                    <th className="whitespace-nowrap px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                      القائمة
                    </th>

                    <th className="whitespace-nowrap px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                      المستخدم
                    </th>

                    <th className="whitespace-nowrap px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                      التاريخ
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {voteRows.map((vote) => (
                    <tr
                      key={vote.id}
                      className="border-t border-blue-800 hover:bg-slate-800"
                    >
                      <td className="px-3 py-3 text-white sm:px-4">
                        {vote.election_title}
                      </td>

                      <td className="px-3 py-3 text-white sm:px-4">
                        {vote.list_name}
                      </td>

                      <td className="px-3 py-3 text-white sm:px-4">
                        {vote.user_name}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-blue-200 sm:px-4">
                        {new Date(vote.created_at).toLocaleString("ar-MA")}
                      </td>
                    </tr>
                  ))}

                  {voteRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-6 text-center text-blue-400"
                      >
                        لا توجد أصوات مسجلة.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}