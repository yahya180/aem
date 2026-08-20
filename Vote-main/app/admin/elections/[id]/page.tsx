import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { notFound, redirect } from "next/navigation";

async function ensureBucketExists(supabase: ReturnType<typeof createAdminSupabaseClient>, bucketName: string) {
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();

  if (listError) {
    throw new Error(`Impossible de vérifier le bucket Supabase: ${listError.message}`);
  }

  const exists = buckets?.some((bucket) => bucket.name === bucketName);

  if (!exists) {
    const { error: createError } = await supabase.storage.createBucket(bucketName, {
      public: true,
      fileSizeLimit: 5242880,
    });

    if (createError && !createError.message.toLowerCase().includes("already exists")) {
      throw new Error(`Erreur création du bucket "${bucketName}": ${createError.message}`);
    }
  }
}

async function addListAction(formData: FormData) {
  "use server";

  const id = String(formData.get("election_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const logoFile = formData.get("logo") as File | null;

  if (!id || !name) {
    throw new Error("Le nom de la liste est obligatoire.");
  }

  const supabase = createAdminSupabaseClient();
  let logoUrl: string | null = null;

  // Upload logo si fourni
  if (logoFile && logoFile.size > 0) {
    try {
      await ensureBucketExists(supabase, "logos");

      const buffer = await logoFile.arrayBuffer();
      const fileName = `${Date.now()}-${logoFile.name.replace(/[^a-z0-9.-]/gi, "_")}`;

      const { error: uploadError } = await supabase.storage
        .from("logos")
        .upload(fileName, new Uint8Array(buffer), {
          contentType: logoFile.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Erreur upload du logo dans le bucket "logos": ${uploadError.message}`);
      }

      const { data } = supabase.storage
        .from("logos")
        .getPublicUrl(fileName);

      if (!data?.publicUrl) {
        throw new Error("Le logo a bien été uploadé, mais l'URL publique est introuvable.");
      }

      logoUrl = data.publicUrl;
    } catch (err) {
      throw new Error(
        `Erreur lors du traitement du logo: ${err instanceof Error ? err.message : "Erreur inconnue"}`
      );
    }
  }

  // Créer la liste
  const { error } = await supabase.from("lists").insert({
    election_id: Number(id),
    name,
    description: description || null,
    logo_url: logoUrl,
  });

  if (error) {
    throw new Error(error.message);
  }

  redirect(`/admin/elections/${id}`);
}

async function addCandidateAction(formData: FormData) {
  "use server";

  const listId = Number(formData.get("list_id") ?? "0");
  const name = String(formData.get("name") ?? "").trim();
  const position = String(formData.get("position") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const photoFile = formData.get("photo") as File | null;

  if (!listId || !name) {
    throw new Error("Le nom du candidat est obligatoire.");
  }

  const supabase = createAdminSupabaseClient();
  let photoUrl: string | null = null;

  // Upload photo si fournie
  if (photoFile && photoFile.size > 0) {
    try {
      await ensureBucketExists(supabase, "candidate-photos");

      const buffer = await photoFile.arrayBuffer();
      const fileName = `${Date.now()}-${photoFile.name.replace(/[^a-z0-9.-]/gi, "_")}`;
      
      const { error: uploadError } = await supabase.storage
        .from("candidate-photos")
        .upload(fileName, new Uint8Array(buffer), {
          contentType: photoFile.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Erreur upload photo: ${uploadError.message}`);
      }

      // Récupérer l'URL publique
      const { data } = supabase.storage
        .from("candidate-photos")
        .getPublicUrl(fileName);
      
      photoUrl = data?.publicUrl || null;
    } catch (err) {
      throw new Error(`Erreur lors du traitement de la photo: ${err instanceof Error ? err.message : "Erreur inconnue"}`);
    }
  }

  // Créer le candidat
  const { error } = await supabase.from("candidates").insert({
    list_id: listId,
    name,
    position: position || null,
    description: description || null,
    photo_url: photoUrl,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data: list } = await supabase.from("lists").select("election_id").eq("id", listId).maybeSingle();
  if (list?.election_id) {
    redirect(`/admin/elections/${list.election_id}`);
  }
  redirect("/admin/elections");
}

async function deleteCandidateAction(formData: FormData) {
  "use server";

  const candidateId = Number(formData.get("candidate_id") ?? "0");
  const electionId = String(formData.get("election_id") ?? "");

  if (!candidateId) {
    throw new Error("ID du candidat manquant.");
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.from("candidates").delete().eq("id", candidateId);

  if (error) {
    throw new Error(error.message);
  }

  redirect(`/admin/elections/${electionId}`);
}

async function deleteListAction(formData: FormData) {
  "use server";

  const listId = Number(formData.get("list_id") ?? "0");
  const electionId = String(formData.get("election_id") ?? "");

  if (!listId) {
    throw new Error("ID de la liste manquant.");
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.from("lists").delete().eq("id", listId);

  if (error) {
    throw new Error(error.message);
  }

  redirect(`/admin/elections/${electionId}`);
}

type ListRecord = {
  id: number;
  name: string;
  description?: string | null;
  candidates?: CandidateRecord[];
};

type CandidateRecord = {
  id: number;
  name: string;
  position?: string | null;
  description?: string | null;
};

export default async function AdminElectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminSupabaseClient();

  const { data: election } = await supabase
    .from("elections")
    .select("*, lists(*, candidates(*))")
    .eq("id", id)
    .maybeSingle();

  if (!election) {
    notFound();
  }

  const lists = Array.isArray(election.lists) ? election.lists : [];

  return (
    <div className="min-h-screen bg-slate-900">
      <Sidebar />
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-blue-400 sm:text-sm">الانتخابات</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">{election.title}</h1>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/admin/elections/${id}/edit`} className="w-full sm:w-auto">
              <Button variant="outline" className="w-full border-blue-600 text-blue-300 hover:bg-blue-900/50 sm:w-auto">تعديل</Button>
            </Link>
            <Button variant="danger" className="w-full bg-red-600 hover:bg-red-700 sm:w-auto">حذف</Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 sm:gap-6">
          <Card className="bg-slate-800/50 border border-blue-800 text-white">
            <CardContent className="p-4 sm:p-5 text-right">
              <h2 className="text-lg font-semibold text-white sm:text-xl">الإدارة</h2>
              <div className="mt-4 space-y-3 text-sm text-blue-200">
                <p><span className="font-medium text-white">الوصف:</span> {election.description || "لا يوجد وصف"}</p>
                <p><span className="font-medium text-white">البداية:</span> {new Date(election.start_date).toLocaleDateString("ar-MA")}</p>
                <p><span className="font-medium text-white">النهاية:</span> {new Date(election.end_date).toLocaleDateString("ar-MA")}</p>
                <p><span className="font-medium text-white">الحالة:</span> {election.status}</p>
                <p><span className="font-medium text-white">النتائج ظاهرة:</span> {election.results_visible ? "نعم" : "لا"}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border border-blue-800 text-white">
            <CardContent className="p-4 sm:p-5 text-right">
              <h2 className="text-lg font-semibold text-white sm:text-xl">إضافة قائمة</h2>
              <form action={addListAction} className="mt-4 space-y-4">
                <input type="hidden" name="election_id" value={id} />
                <div className="space-y-2">
                  <label className="text-sm font-medium text-blue-100">الاسم</label>
                  <Input name="name" placeholder="القائمة أ" className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-blue-100">الوصف</label>
                  <Input name="description" placeholder="وصف القائمة" className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-blue-100">الشعار</label>
                  <Input name="logo" type="file" accept="image/*" className="bg-slate-900/50 border-blue-600 text-white file:text-blue-300" />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">إضافة القائمة</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 space-y-6 text-right">
          <h2 className="text-xl font-bold text-white sm:text-2xl">القوائم المرشحة</h2>

          {lists.length === 0 ? (
            <Card className="bg-slate-800/50 border border-blue-800 text-white">
              <CardContent className="p-5 text-sm text-blue-400">لا توجد قوائم لهذه الانتخابات.</CardContent>
            </Card>
          ) : (
            lists.map((list: ListRecord) => (
              <Card key={list.id} className="bg-slate-800/50 border border-blue-800 text-white">
                <CardContent className="p-5">
                  <div className="mb-4 flex flex-col gap-3 border-b border-blue-800 pb-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-xl font-semibold text-white">{list.name}</p>
                      <p className="text-sm text-blue-200">{list.description || "لا يوجد وصف"}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="border-blue-600 text-blue-300 hover:bg-blue-900/50">تعديل</Button>
                      <form action={deleteListAction} style={{ display: "inline" }}>
                        <input type="hidden" name="list_id" value={list.id} />
                        <input type="hidden" name="election_id" value={id} />
                        <Button variant="danger" size="sm" type="submit" className="bg-red-600 hover:bg-red-700">حذف</Button>
                      </form>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                    <div className="rounded-xl border border-blue-800 bg-slate-900/50 p-4 text-right">
                      <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-blue-300">إضافة مرشح</p>
                      <form action={addCandidateAction} className="space-y-3">
                        <input type="hidden" name="list_id" value={list.id} />
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-blue-100">الاسم</label>
                          <Input name="name" placeholder="اسم المرشح" className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" required />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-blue-100">المنصب</label>
                          <Input name="position" placeholder="رئيس، أمين مال..." className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-blue-100">الصورة</label>
                          <Input name="photo" type="file" accept="image/*" className="bg-slate-900/50 border-blue-600 text-white file:text-blue-300" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-blue-100">الوصف</label>
                          <Input name="description" placeholder="وصف المرشح" className="bg-slate-900/50 border-blue-600 text-white placeholder:text-blue-300/70" />
                        </div>
                        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">إضافة مرشح</Button>
                      </form>
                    </div>

                    <div className="rounded-xl border border-blue-800 bg-slate-900/30 p-4 text-right">
                      <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-blue-300">المرشحون</p>
                      <div className="space-y-3">
                        {(list.candidates ?? []).length === 0 ? (
                          <p className="text-sm text-blue-400">لا يوجد مرشحون في هذه القائمة.</p>
                        ) : (
                          (list.candidates ?? []).map((candidate: CandidateRecord) => (
                            <div key={candidate.id} className="rounded-xl border border-blue-800 bg-slate-800/50 p-3">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="font-medium text-white">{candidate.name}</p>
                                  <p className="text-xs text-blue-300">{candidate.position || "المنصب غير محدد"}</p>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="border-blue-600 text-blue-300 hover:bg-blue-900/50">تعديل</Button>
                                  <form action={deleteCandidateAction} style={{ display: "inline" }}>
                                    <input type="hidden" name="candidate_id" value={candidate.id} />
                                    <input type="hidden" name="election_id" value={id} />
                                    <Button variant="danger" size="sm" type="submit" className="bg-red-600 hover:bg-red-700">حذف</Button>
                                  </form>
                                </div>
                              </div>
                              <p className="mt-2 text-sm text-blue-200">{candidate.description || "لا يوجد وصف"}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}