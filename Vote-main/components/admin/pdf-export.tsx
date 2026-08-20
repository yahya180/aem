"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ElectionResultSummary } from "@/lib/election-results";
import { Download } from "lucide-react";
import autoTable from "jspdf-autotable";
import jsPDF from "jspdf";
import { ASSOCIATION_LOGO_BASE64 } from "./logo";

// --- Type personnalisé pour éviter l'erreur 'any' ---
type JsPDFWithAutoTable = jsPDF & {
  lastAutoTable?: {
    finalY: number;
  };
};
// -----------------------------------------------------

export type VoteExportRow = {
  id: string | number;
  election_id: string | number;
  list_id: string | number;
  election_title: string;
  list_name: string;
  user_name: string;
  created_at: string;
};

export type BoardMember = {
  name: string;
  position: string | null;
};

function formatDateTime(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function pluralizeFr(word: string): string {
  const w = word.trim();
  if (!w) return w;
  if (w.endsWith("s") || w.endsWith("x")) {
    return w;
  }
  return `${w}s`;
}

function getElectedSectionTitle(
  boardMembers: BoardMember[],
  electionTitle: string,
): string {
  const positions = Array.from(
    new Set(
      boardMembers
        .map((member) => member.position?.trim())
        .filter((position): position is string => Boolean(position)),
    ),
  );

  if (positions.length === 1) {
    return `${pluralizeFr(positions[0])} élu(e)s`;
  }

  const normalizedTitle = electionTitle.toLowerCase();

  if (normalizedTitle.includes("délégué")) {
    return "Délégués élu(e)s";
  }

  if (normalizedTitle.includes("représentant")) {
    return "Représentants élu(e)s";
  }

  if (normalizedTitle.includes("bureau")) {
    return "Bureau exécutif élu";
  }

  return "Bureau exécutif élu";
}

function addPdfHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  generatedAt: string,
  options?: { showLogo?: boolean },
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const showLogo = options?.showLogo ?? true;

  const logoSize = 40;
  const logoX = 22;
  const logoY = 12;

  const textX = showLogo ? logoX + logoSize + 12 : 22;

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 64, "F");

  if (showLogo) {
    try {
      const cx = logoX + logoSize / 2;
      const cy = logoY + logoSize / 2;
      const radius = logoSize / 2;

      doc.saveGraphicsState();
      doc.circle(cx, cy, radius, null as unknown as string);
      doc.clip();
      doc.discardPath();

      doc.addImage(
        ASSOCIATION_LOGO_BASE64,
        "PNG",
        logoX,
        logoY,
        logoSize,
        logoSize,
      );

      doc.restoreGraphicsState();
    } catch {
      // ignore
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);

  doc.text(
    "Association des Étudiants Mauritaniens au Maroc",
    textX,
    28,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  doc.text(title, textX, 46);

  doc.setTextColor(219, 234, 254);
  doc.setFontSize(8);

  doc.text(
    `Généré le ${generatedAt}`,
    pageWidth - 22,
    24,
    { align: "right" },
  );

  doc.setFontSize(10);

  doc.text(
    subtitle,
    pageWidth - 22,
    46,
    { align: "right" },
  );
}

function drawInfoBoxes(
  doc: jsPDF,
  items: { label: string; value: string }[],
  startY: number,
  pageWidth: number,
  columns = 2,
) {
  const margin = 22;
  const gap = 10;
  const boxHeight = 34;

  const usableWidth = pageWidth - margin * 2;
  const boxWidth = (usableWidth - gap * (columns - 1)) / columns;

  items.forEach((item, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);

    const x = margin + col * (boxWidth + gap);
    const y = startY + row * (boxHeight + gap);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);

    doc.roundedRect(x, y, boxWidth, boxHeight, 4, 4, "FD");

    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    doc.text(item.label.toUpperCase(), x + 10, y + 13);

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

    doc.text(item.value, x + 10, y + 26);
  });

  const rows = Math.ceil(items.length / columns);

  return startY + rows * (boxHeight + gap);
}

function drawDescriptionBlock(
  doc: jsPDF,
  description: string,
  startY: number,
  pageWidth: number,
) {
  const margin = 22;
  const usableWidth = pageWidth - margin * 2;
  const trimmed = description.trim();

  if (!trimmed) {
    return startY;
  }

  const paddingX = 14;
  const paddingY = 12;
  const labelHeight = 16;
  const lineHeight = 13;
  const textWidth = usableWidth - paddingX * 2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const lines = doc.splitTextToSize(trimmed, textWidth) as string[];

  const pageHeight = doc.internal.pageSize.getHeight();
  const bottomMargin = 40;

  let cursorY = startY;
  let remainingLines = lines;

  while (remainingLines.length > 0) {
    const availableHeight =
      pageHeight - bottomMargin - cursorY - paddingY * 2 - labelHeight;

    const maxLinesOnPage = Math.max(
      1,
      Math.floor(availableHeight / lineHeight),
    );

    if (availableHeight < lineHeight) {
      doc.addPage();
      cursorY = 40;
      continue;
    }

    const linesForThisPage = remainingLines.slice(0, maxLinesOnPage);
    remainingLines = remainingLines.slice(maxLinesOnPage);

    const blockHeight =
      linesForThisPage.length * lineHeight + paddingY * 2 + labelHeight;

    doc.setFillColor(239, 246, 255);
    doc.roundedRect(margin, cursorY, usableWidth, blockHeight, 6, 6, "F");

    doc.setFillColor(37, 99, 235);
    doc.roundedRect(margin, cursorY, 4, blockHeight, 2, 2, "F");

    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);

    doc.text("CONTEXTE", margin + paddingX, cursorY + paddingY + 2);

    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    linesForThisPage.forEach((line, index) => {
      doc.text(
        line,
        margin + paddingX,
        cursorY + paddingY + labelHeight + index * lineHeight,
      );
    });

    cursorY += blockHeight + 14;

    if (remainingLines.length > 0) {
      doc.addPage();
      cursorY = 40;
    }
  }

  return cursorY;
}

/* =========================================================
   EXPORT DES VOTES
========================================================= */

export function VotesPdfExport({
  votes,
}: {
  votes: VoteExportRow[];
}) {
  const handleDownload = () => {
    if (!votes.length) {
      window.alert("Aucun vote à exporter pour le moment.");
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    }) as JsPDFWithAutoTable;

    const generatedAt = formatDateTime(new Date());

    addPdfHeader(
      doc,
      "AEM-MAROC — Liste des votes",
      "Administration",
      generatedAt,
    );

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(`Total de votes : ${votes.length}`, 22, 90);

    autoTable(doc, {
      startY: 108,
      head: [["Élection", "Liste / Candidat", "Utilisateur", "Date du vote"]],
      body: votes.map((vote) => [
        vote.election_title || "-",
        vote.list_name || "-",
        vote.user_name || "-",
        formatDateTime(vote.created_at),
      ]),
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 6, overflow: "linebreak" },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    // Correction du 'any' ici
    const finalY = (doc.lastAutoTable?.finalY ?? 120) + 20;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);

    doc.text(`Date de génération : ${generatedAt}`, 22, finalY);

    doc.save(
      `VoteCampus-votes-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  return (
    <Button
      onClick={handleDownload}
      className="w-full bg-blue-600 hover:bg-blue-700 sm:w-auto"
      size="md"
      type="button"
    >
      <Download className="ml-2 h-4 w-4" />
      تحميل PDF
    </Button>
  );
}

/* =========================================================
   EXPORT DES RÉSULTATS
========================================================= */

export function ResultsPdfExport({
  results,
}: {
  results: ElectionResultSummary[];
}) {
  const handleDownload = () => {
    const filteredResults = results.filter(
      (result) => result.total_votes > 0,
    );

    if (!filteredResults.length) {
      window.alert("Aucun résultat à exporter pour le moment.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4",
    }) as JsPDFWithAutoTable;

    const generatedAt = formatDateTime(new Date());

    const totalVoters = filteredResults.reduce(
      (sum, result) => sum + result.total_voters,
      0,
    );

    const totalVotes = filteredResults.reduce(
      (sum, result) => sum + result.total_votes,
      0,
    );

    const overallWinner = filteredResults
      .map((result) => ({
        title: result.title,
        winner: result.winner,
        isTie: result.isTie,
      }))
      .find((result) => result.winner && result.winner !== "-");

    addPdfHeader(
      doc,
      "Association des Étudiants Mauritaniens au Maroc — Résultats des élections",
      "Administration",
      generatedAt,
    );

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(`Total de votants : ${totalVoters}`, 22, 90);
    doc.text(`Total de votes : ${totalVotes}`, 220, 90);
    doc.text(
      `${overallWinner?.isTie ? "Résultat :" : "Gagnant :"} ${overallWinner?.winner ?? "-"}`,
      440,
      90,
    );

    autoTable(doc, {
      startY: 110,
      head: [
        [
          "Élection",
          "Liste / Candidat",
          "Nombre de votes",
          "Pourcentage",
          "Classement",
        ],
      ],
      body: filteredResults.flatMap((result) =>
        result.rows.map((row) => [
          result.title,
          row.list_name || "-",
          String(row.vote_count),
          `${row.percentage.toFixed(1)}%`,
          `#${row.rank}`,
        ]),
      ),
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 6, overflow: "linebreak" },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(
      `AEM-MAROC-resultats-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  return (
    <Button
      onClick={handleDownload}
      className="w-full bg-blue-600 hover:bg-blue-700 sm:w-auto"
      size="md"
      type="button"
    >
      <Download className="ml-2 h-4 w-4" />
      تحميل النتائج PDF
    </Button>
  );
}

/* =========================================================
   EXPORT D'UN SEUL RÉSULTAT
========================================================= */

export function SingleResultPdfExport({
  result,
  boardMembers = [],
}: {
  result: ElectionResultSummary;
  boardMembers?: BoardMember[];
}) {
  const [description, setDescription] = useState("");

  const [commissionPresident, setCommissionPresident] = useState("");
  const [commissionVicePresident, setCommissionVicePresident] = useState("");
  const [commissionRapporteur, setCommissionRapporteur] = useState("");

  const handleDownload = () => {
    if (!result.total_votes) {
      window.alert("Aucune donnée de vote pour cette élection.");
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "pt",
      format: "a4",
    }) as JsPDFWithAutoTable; // Correction du 'any' ici

    const pageWidth = doc.internal.pageSize.getWidth();
    const generatedAt = formatDateTime(new Date());

    const participationRate =
      result.total_voters > 0
        ? (result.total_votes / result.total_voters) * 100
        : 0;

    addPdfHeader(
      doc,
      `Procès-verbal — ${result.title}`,
      "Résultats de l'élection",
      generatedAt,
    );

    const infoBoxesStartY = drawDescriptionBlock(
      doc,
      description,
      82,
      pageWidth,
    );

    let cursorY = drawInfoBoxes(
      doc,
      [
        { label: "Votants inscrits", value: String(result.total_voters) },
        { label: "Votes exprimés", value: String(result.total_votes) },
        {
          label: "Taux de participation",
          value: `${participationRate.toFixed(1)}%`,
        },
        {
          label: result.isTie ? "Résultat" : "Liste gagnante",
          value: result.winner || "-",
        },
      ],
      infoBoxesStartY,
      pageWidth,
      2,
    );

    cursorY += 10;

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Résultats de l’élection", 22, cursorY);

    autoTable(doc, {
      startY: cursorY + 10,
      head: [["Liste / Candidat", "Voix", "Pourcentage", "Classement"]],
      body: result.rows.map((row) => [
        row.list_name || "-",
        String(row.vote_count),
        `${row.percentage.toFixed(1)}%`,
        `#${row.rank}`,
      ]),
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 6, overflow: "linebreak" },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 22, right: 22 },
    });

    // Correction du 'any' ici
    let afterResultsY = (doc.lastAutoTable?.finalY ?? cursorY + 10) + 20;

    if (boardMembers.length > 0) {
      const pageHeight = doc.internal.pageSize.getHeight();

      if (afterResultsY > pageHeight - 140) {
        doc.addPage();
        afterResultsY = 40;
      }

      const electedSectionTitle = getElectedSectionTitle(
        boardMembers,
        result.title,
      );

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);

      doc.text(electedSectionTitle, 22, afterResultsY);

      autoTable(doc, {
        startY: afterResultsY + 10,
        head: [["Poste", "Nom complet"]],
        body: boardMembers.map((member) => [
          member.position || "-",
          member.name || "-",
        ]),
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 4,
          overflow: "linebreak",
          valign: "middle",
        },
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 22, right: 22 },
      });

      // Correction du 'any' ici
      afterResultsY = (doc.lastAutoTable?.finalY ?? afterResultsY + 10) + 12;
    }

    const commissionTitleY = afterResultsY + 10;

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);

    doc.text(
      "Commission indépendante des élections",
      pageWidth / 2,
      commissionTitleY,
      { align: "center" },
    );

    const margin = 22;
    const gap = 8;
    const columnWidth = (pageWidth - margin * 2 - gap * 2) / 3;
    const cardHeight = 82;
    const cardTopY = commissionTitleY + 18;

    const commissionMembers = [
      { role: "Président", name: commissionPresident.trim() || "-" },
      { role: "Vice-président", name: commissionVicePresident.trim() || "-" },
      { role: "Rapporteur", name: commissionRapporteur.trim() || "-" },
    ];

    commissionMembers.forEach((member, index) => {
      const x = margin + index * (columnWidth + gap);
      const centerX = x + columnWidth / 2;
      const nameY = cardTopY + 28;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, cardTopY, columnWidth, cardHeight, 4, 4, "FD");

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(member.role, centerX, cardTopY + 14, { align: "center" });

      const nameLines = doc.splitTextToSize(
        member.name,
        columnWidth - 16,
      );

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(nameLines, centerX, nameY, { align: "center" });

      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.7);
      doc.line(
        x + 12,
        cardTopY + cardHeight - 18,
        x + columnWidth - 12,
        cardTopY + cardHeight - 18,
      );
    });

    doc.save(
      `AEM-MAROC-resultats-${result.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${new Date()
        .toISOString()
        .slice(0, 10)}.pdf`,
    );
  };

  return (
    <div className="flex w-full flex-col items-end gap-3 sm:w-auto">
      {/* Description */}
      <textarea
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="الوصف ليظهر في ملف PDF (اختياري)"
        rows={2}
        className="w-full resize-none rounded-lg border border-slate-700 bg-black px-3 py-2 text-sm text-white shadow-sm outline-none transition focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 sm:w-72"
      />

      {/* Commission indépendante des élections */}
      <div className="w-full rounded-xl border border-slate-700 bg-black p-3 sm:w-72">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-yellow-500">
          اللجنة المستقلة للانتخابات
        </p>

        <div className="space-y-2">
          {/* Président */}
          <input
            type="text"
            value={commissionPresident}
            onChange={(event) => setCommissionPresident(event.target.value)}
            placeholder="رئيس"
            className="w-full rounded-lg border border-slate-700 bg-black px-3 py-2 text-sm text-white shadow-sm outline-none transition focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
          />

          {/* Vice-président */}
          <input
            type="text"
            value={commissionVicePresident}
            onChange={(event) => setCommissionVicePresident(event.target.value)}
            placeholder="نائب الرئيس"
            className="w-full rounded-lg border border-slate-700 bg-black px-3 py-2 text-sm text-white shadow-sm outline-none transition focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
          />

          {/* Rapporteur */}
          <input
            type="text"
            value={commissionRapporteur}
            onChange={(event) => setCommissionRapporteur(event.target.value)}
            placeholder="مقرر"
            className="w-full rounded-lg border border-slate-700 bg-black px-3 py-2 text-sm text-white shadow-sm outline-none transition focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
          />
        </div>
      </div>

      {/* Télécharger */}
      <Button
        onClick={handleDownload}
        variant="outline"
        className="w-full border-yellow-500 text-yellow-500 hover:bg-yellow-500/10 sm:w-auto"
        size="sm"
        type="button"
      >
        <Download className="ml-2 h-4 w-4" />
        تحميل PDF
      </Button>
    </div>
  );
}