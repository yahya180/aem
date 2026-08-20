"use client";

import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { castVote } from "@/lib/auth/actions";
import { getStatusLabel } from "@/lib/utils";

// --- Types pour éviter l'erreur 'any' ---
type ListRecord = {
  id: string;
  name: string;
};

type ElectionWithLists = {
  id: string;
  title: string;
  lists?: ListRecord[];
};
// -------------------------------------

export function ElectionVote({
  election,
  hasAlreadyVoted,
  status,
  userId,
}: {
  election: ElectionWithLists; // Remplacement de 'any'
  hasAlreadyVoted: boolean;
  status: "upcoming" | "active" | "finished";
  userId?: string | null;
}) {
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVote = async () => {
    if (!selectedListId) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (!userId) {
        throw new Error("يجب أن تكون مسجلاً للدخول للتصويت.");
      }

      const result = await castVote(String(election.id), selectedListId, userId);

      if (result.error) {
        throw new Error(result.error);
      }

      setMessage("تم تسجيل صوتك بنجاح.");
      setDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطأ أثناء تسجيل الصوت.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const lists = election.lists ?? [];

  // Dictionnaire pour traduire le statut en arabe
  const statusMap: Record<string, string> = {
    active: "نشطة",
    upcoming: "قادمة",
    finished: "منتهية",
  };
  const displayStatus = statusMap[status] || getStatusLabel(status);

  return (
    <div className="space-y-6 text-right">
      <Card className="p-5 bg-slate-800/50 border-slate-700 text-white">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold text-white">تصويت</h3>
          <Badge className="bg-blue-900/50 text-blue-300 border border-blue-800">{displayStatus}</Badge>
        </div>

        {status === "active" && !hasAlreadyVoted ? (
          <>
            <p className="mt-3 text-sm text-blue-200">اختر قائمة أدناه لتأكيد صوتك.</p>
            <div className="mt-5 space-y-3">
              {lists.map((list) => (
                <Button
                  key={list.id}
                  variant={selectedListId === list.id ? "default" : "outline"}
                  className={`w-full justify-between ${
                    selectedListId === list.id 
                      ? "bg-blue-600 text-white hover:bg-blue-700" 
                      : "border-blue-600 text-blue-300 hover:bg-blue-900/50"
                  }`}
                  onClick={() => {
                    setSelectedListId(list.id);
                    setDialogOpen(true);
                  }}
                >
                  <span>{list.name}</span>
                  <span className="text-xs">تصويت</span>
                </Button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-xl bg-slate-900/50 p-4 text-sm text-blue-200 border border-blue-800">
            {hasAlreadyVoted ? "لقد شاركت بالفعل في هذه الانتخابات." : "الانتخابات غير مفتوحة للتصويت."}
          </div>
        )}

        {error ? <div className="mt-4 rounded-xl border border-red-800 bg-red-900/30 p-3 text-sm text-red-300">{error}</div> : null}

        {message ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-900/30 border border-emerald-800 p-4 text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            {message}
          </div>
        ) : null}
      </Card>

      <Card className="p-5 bg-slate-800/50 border-slate-700 text-white">
        {/* flex-row-reverse pour aligner l'icône à droite en RTL */}
        <div className="flex items-center gap-3 flex-row-reverse justify-end">
          <ShieldCheck className="h-5 w-5 text-blue-400" />
          <p className="font-medium text-white">الحماية</p>
        </div>
        <p className="mt-3 text-sm text-blue-200">لا يمكن لكل مستخدم التصويت إلا مرة واحدة في هذه الانتخابات.</p>
      </Card>

      <ConfirmDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={() => void handleVote()}
        title="تأكيد التصويت"
        description="هل أنت متأكد من رغبتك في التصويت لهذه القائمة؟ لا يمكن التراجع عن هذا الإجراء."
      />
    </div>
  );
}