import { SingleResultPdfExport } from "@/components/admin/pdf-export";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/admin";
import { calculateElectionResults, type ElectionResultSummary } from "@/lib/election-results";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

// --- Définition des types pour la BDD ---
type Election = {
  id: string;
  title: string;
  status: string;
  results_visible: boolean;
};

type Vote = {
  id: string;
  election_id: string;
  list_id: string;
  user_id: string;
};

type Candidate = {
  id: string;
  list_id: string;
  name: string;
  position: string | null;
};

type ElectionResultRow = {
  list_id: string | number;
  list_name: string;
  vote_count: number;
  percentage: number;
  rank: number;
  is_winner: boolean;
  is_tied?: boolean;
};
// -----------------------------------------

export default async function AdminResultsPage() {
  await requireAdmin();
  const supabase = createAdminSupabaseClient();

  const { data: elections = [] } = await supabase
    .from("elections")
    .select("id, title, status, results_visible")
    .order("created_at", { ascending: false });

  const electionList = (elections ?? []) as Election[];

  const { data: lists = [] } = await supabase
    .from("lists")
    .select("id, name")
    .order("id", { ascending: true });

  const listNameById = new Map<string, string>(
    (lists ?? []).map((list: { id: string; name: string }) => [String(list.id), list.name ?? "-"])
  );

  const { data: votes = [] } = await supabase
    .from("votes")
    .select("id, election_id, list_id, user_id")
    .order("created_at", { ascending: false });

  // Bureau exécutif : on récupère tous les candidats de toutes les listes
  const { data: candidates = [] } = await supabase
    .from("candidates")
    .select("id, list_id, name, position")
    .order("id", { ascending: true });

  const candidatesByListId = new Map<string, { name: string; position: string | null }[]>();
  for (const candidate of candidates as Candidate[]) {
    const key = String(candidate.list_id);
    const current = candidatesByListId.get(key) ?? [];
    current.push({ name: candidate.name, position: candidate.position ?? null });
    candidatesByListId.set(key, current);
  }

  const electionMeta = new Map<string, Election>(
    electionList.map((election) => [String(election.id), election])
  );

  // On utilise le type importé (ElectionResultSummary) au lieu du type local
  const electionResults = electionList.map((election) =>
    calculateElectionResults({
      id: election.id,
      title: election.title,
      votes: (votes ?? []).filter(
        (vote: Vote) => String(vote.election_id) === String(election.id)
      ),
      listNameById,
    })
  ) as ElectionResultSummary[];

  // Pour chaque résultat, on rassemble les candidats de la liste gagnante
  const boardMembersByResultId = new Map<
    string,
    { name: string; position: string | null }[]
  >();

  for (const result of electionResults) {
    const winningRows = result.rows.filter((row: ElectionResultRow) => row.is_winner);
    const members = winningRows.flatMap(
      (row: ElectionResultRow) => candidatesByListId.get(String(row.list_id)) ?? []
    );
    boardMembersByResultId.set(String(result.id), members);
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <Sidebar />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 sm:mb-8 text-right">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-blue-400 sm:text-sm">
                الإدارة
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                النتائج
              </h1>
            </div>
          </div>
        </div>

<div className="grid gap-4 sm:gap-6">
          {electionResults.map((result) => (
            <Card key={result.id} className="overflow-hidden bg-slate-800/50 border border-blue-800 text-white">
              <CardContent className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 text-right">
                        <h2 className="break-words text-lg font-semibold text-white sm:text-xl">
                          {result.title}
                        </h2>

                        <p className="text-sm text-blue-300">
                          الحالة:{" "}
                          {electionMeta.get(String(result.id))?.status ?? "-"}
                        </p>
                      </div>

                      <span className="inline-flex w-fit rounded-full bg-blue-900/50 px-3 py-1 text-xs font-medium text-blue-300">
                        {electionMeta.get(String(result.id))?.results_visible
                          ? "ظاهر"
                          : "مخفي"}
                      </span>
                    </div>

                    {result.total_votes > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-blue-200">
                        <span>
                          <span className="font-medium text-white">
                            الناخبون:
                          </span>{" "}
                          {result.total_voters}
                        </span>

                        <span>
                          <span className="font-medium text-white">
                            الأصوات:
                          </span>{" "}
                          {result.total_votes}
                        </span>

                        <span>
                          <span className="font-medium text-white">
                            {result.isTie ? "النتيجة:" : "الفائز:"}
                          </span>{" "}
                          {result.winner}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-4 text-sm text-blue-400">
                        لا توجد أصوات مسجلة لهذه الانتخابات.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end">
                    {result.total_votes > 0 ? (
                      <SingleResultPdfExport
                        result={result}
                        boardMembers={boardMembersByResultId.get(String(result.id)) ?? []}
                      />
                    ) : (
                      <span className="inline-flex items-center rounded-xl border border-blue-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-blue-400">
                        لا توجد نتائج
                      </span>
                    )}
                  </div>
                </div>

                {result.total_votes > 0 && (
                  <div className="mt-5 overflow-x-auto">
                    <table className="min-w-full text-right text-sm">
                      <thead className="bg-slate-900/50 text-blue-300">
                        <tr>
                          <th className="px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                            القائمة / المرشح
                          </th>

                          <th className="px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                            الأصوات
                          </th>

                          <th className="px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                            النسبة المئوية
                          </th>

                          <th className="px-3 py-3 text-xs uppercase tracking-[0.2em] sm:px-4">
                            الترتيب
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {result.rows.map((row: ElectionResultRow) => (
                          <tr
                            key={`${result.id}-${row.list_name}`}
                            className="border-t border-blue-800"
                          >
                            <td className="px-3 py-3 text-white sm:px-4">
                              {row.list_name}
                            </td>

                            <td className="px-3 py-3 text-white sm:px-4">
                              {row.vote_count}
                            </td>

                            <td className="px-3 py-3 text-blue-200 sm:px-4">
                              {row.percentage.toFixed(1)}%
                            </td>

                            <td className="px-3 py-3 text-blue-200 sm:px-4">
                              #{row.rank}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {electionResults.length === 0 && (
            <Card className="bg-slate-800/50 border border-blue-800 text-white">
              <CardContent className="p-4 text-sm text-blue-400 text-right sm:p-5">
                لا توجد انتخابات لعرض النتائج.
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );

}