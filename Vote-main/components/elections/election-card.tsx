import Image from "next/image";
import Link from "next/link";
import { CalendarDays, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { computeElectionStatus, formatDate, getStatusLabel } from "@/lib/utils";
import type { Election } from "@/types";

export function ElectionCard({ election }: { election: Election }) {
  const status = computeElectionStatus(election.start_date, election.end_date);
  const listsCount = election.lists?.length ?? 0;

  // --- Dictionnaire pour traduire le statut en arabe ---
  const statusMap: Record<string, string> = {
    active: "نشطة",
    upcoming: "قادمة",
    finished: "منتهية",
  };
  const displayStatus = statusMap[status] || getStatusLabel(status);
  // -----------------------------------------------------

  return (
    <Card className="min-w-0 overflow-hidden border-slate-700 bg-slate-800/50 text-white">
      {/* Fond sombre pour l'image si l'image n'a pas de fond */}
      <div className="relative h-40 w-full bg-slate-800">
        <Image
          src="/election-vote.png"
          alt={election.title}
          fill
          className="object-cover"
        />
      </div>
      <CardHeader>
        <div className="flex items-start justify-between gap-4 text-right">
          <h3 className="min-w-0 flex-1 break-words text-xl font-semibold leading-tight text-white">
            {election.title}
          </h3>
          <Badge className="shrink-0 whitespace-nowrap border border-blue-800 bg-slate-900/50 px-4 py-2 text-sm font-medium text-blue-400">
            {displayStatus}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-right">
        <p className="text-sm text-blue-200">{election.description}</p>
        <div className="space-y-2 text-sm text-blue-200">
          {/* justify-end pour aligner à droite en RTL */}
          <div className="flex items-center gap-2 justify-end">
            <span>{formatDate(election.start_date)} - {formatDate(election.end_date)}</span>
            <CalendarDays className="h-4 w-4 text-blue-400" />
          </div>
          <div className="flex items-center gap-2 justify-end">
            <span>{listsCount} قوائم</span>
            <UsersRound className="h-4 w-4 text-blue-400" />
          </div>
        </div>
        <Link href={`/elections/${election.id}`}>
          <Button className="w-full bg-blue-600 hover:bg-blue-700">عرض</Button>
        </Link>
      </CardContent>
    </Card>
  );
}