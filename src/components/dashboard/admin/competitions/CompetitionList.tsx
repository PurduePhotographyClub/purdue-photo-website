import PaginatedList from "@/components/dashboard/PaginatedList";
import { Archive, Edit3, ExternalLink, Plus, RefreshCw, Trash2 } from "lucide-react";
import { CompetitionPlacementBadge } from "@/components/CompetitionPlacementBadge";
import {
  getCompetitionDiscordUrl,
  STATUS_ACTION_LABELS,
  STATUS_LABELS,
} from "@/lib/competition-discord";
import {
  STATUS_TRANSITIONS,
  adminCompetitionStatusColor,
  type Competition,
  type CompetitionResult,
  type CompetitionStatus,
} from "./types";
import { getValidImageDimension } from "@/lib/image-dimensions";
import { formatDateOnly } from "@/lib/date-only";

const primaryActionClass = "inline-flex min-h-11 w-full items-center justify-center gap-2 bg-white px-4 text-[10px] uppercase tracking-[0.14em] text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto";
const secondaryActionClass = "inline-flex min-h-11 items-center justify-center gap-2 border border-neutral-800 px-3 text-[10px] uppercase tracking-[0.12em] text-neutral-400 transition-colors hover:border-neutral-600 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-neutral-400 disabled:cursor-not-allowed disabled:opacity-40";
const syncActionClass = "inline-flex min-h-11 items-center justify-center gap-2 border border-amber-900/70 px-3 text-[10px] uppercase tracking-[0.12em] text-amber-300 transition-colors hover:border-amber-700 hover:text-amber-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-amber-400";
const dangerActionClass = "inline-flex min-h-11 items-center justify-center gap-2 border border-red-950/70 px-3 text-[10px] uppercase tracking-[0.12em] text-red-400 transition-colors hover:border-red-900 hover:text-red-300 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-red-400";

interface CompetitionListProps {
  archivingCompetitionId: string | null;
  competitions: Competition[];
  onAdvanceStatus: (competition: Competition, status: CompetitionStatus) => void;
  onArchiveDiscordForum: (competition: Competition) => void;
  onCompetitionEdit: (competition: Competition) => void;
  onDeleteRequest: (competition: Competition) => void;
  onResultEdit: (competitionId: string, result: CompetitionResult) => void;
  onResultUpload: (competitionId: string, place: number) => void;
  onRetryDiscordSync: (competitionId: string) => void;
}

function placeLabel(place: number) {
  if (place === 1) return "1st Place";
  if (place === 2) return "2nd Place";
  return "3rd Place";
}

export default function CompetitionList({
  archivingCompetitionId,
  competitions,
  onAdvanceStatus,
  onArchiveDiscordForum,
  onCompetitionEdit,
  onDeleteRequest,
  onResultEdit,
  onResultUpload,
  onRetryDiscordSync,
}: CompetitionListProps) {
  if (competitions.length === 0) {
    return (
      <div className="border border-dashed border-neutral-800 px-5 py-14 text-center">
        <p className="text-sm text-neutral-400">No competitions on this page.</p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-600">Create a draft to begin the next photo challenge.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {competitions.map((competition) => {
        const nextStatus = STATUS_TRANSITIONS[competition.status];
        const results = (competition.results ?? []).toSorted((first, second) => first.place - second.place);
        const nextOpenPlace = ([1, 2, 3] as const).find((place) => !results.some((result) => result.place === place));
        const discordForumUrl = getCompetitionDiscordUrl(competition.discordForumChannelId);

        return (
          <article key={competition.id} className="border border-neutral-800 bg-white/[0.02] p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm text-neutral-100">{competition.title}</h2>
                  <span className={`text-[10px] uppercase tracking-[0.16em] ${adminCompetitionStatusColor[competition.status]}`}>{STATUS_LABELS[competition.status]}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {competition.theme && <span className="text-[10px] text-neutral-500">Theme: {competition.theme}</span>}
                  {competition.submissionDeadline && <span className="text-[10px] text-neutral-500">Due {formatDateOnly(competition.submissionDeadline)}</span>}
                  <span className="text-[10px] text-neutral-600">{results.length}/3 results</span>
                  {(discordForumUrl || competition.status !== "closed") && (
                    <span className={`text-[10px] ${competition.discordSyncStatus === "failed" ? "text-red-400" : "text-neutral-600"}`}>
                      Discord: {competition.discordSyncStatus}
                    </span>
                  )}
                </div>
                {competition.discordSyncError && <p className="mt-2 max-w-3xl text-[10px] text-red-400">{competition.discordSyncError}</p>}
              </div>

              <div className="flex w-full flex-col gap-2 lg:w-auto lg:items-end">
                {nextStatus && (
                  <button
                    type="button"
                    onClick={() => onAdvanceStatus(competition, nextStatus)}
                    className={primaryActionClass}
                  >
                    {STATUS_ACTION_LABELS[nextStatus]}
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:justify-end">
                  {(competition.status === "judging" || competition.status === "closed") && (
                    <button
                      type="button"
                      disabled={!nextOpenPlace}
                      onClick={() => nextOpenPlace && onResultUpload(competition.id, nextOpenPlace)}
                      className={secondaryActionClass}
                    >
                      <Plus size={12} /> {nextOpenPlace ? "Add Result" : "Results Full"}
                    </button>
                  )}
                  {discordForumUrl && (
                    <a href={discordForumUrl} target="_blank" rel="noopener noreferrer" className={secondaryActionClass}>
                      Open Forum <ExternalLink size={12} />
                    </a>
                  )}
                  {competition.discordSyncStatus !== "synced" && (
                    <button type="button" onClick={() => onRetryDiscordSync(competition.id)} className={syncActionClass}>
                      <RefreshCw size={12} /> {competition.discordSyncStatus === "failed" ? "Retry Discord Sync" : "Sync Discord Forum"}
                    </button>
                  )}
                  {competition.status === "closed" &&
                    competition.discordSyncStatus === "synced" &&
                    discordForumUrl && (
                      <button
                        type="button"
                        disabled={archivingCompetitionId === competition.id}
                        onClick={() => onArchiveDiscordForum(competition)}
                        className={secondaryActionClass}
                      >
                        <Archive size={12} />
                        {archivingCompetitionId === competition.id
                          ? "Archiving..."
                          : "Archive Forum"}
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => onCompetitionEdit(competition)}
                    className={secondaryActionClass}
                  >
                    <Edit3 size={12} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest(competition)}
                    className={dangerActionClass}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </div>

            {results.length > 0 && (
              <PaginatedList items={results} label="Competition results">
                {(pageItems) => (
                  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                    {pageItems.map((result) => {
                      const thumbnailUrl = result.thumbnailUrl ?? result.imageUrl;
                      return (
                        <div key={result.id} className="overflow-hidden border border-neutral-800 bg-black/20">
                          <div className="overflow-hidden bg-neutral-900">
                            <img
                              src={thumbnailUrl}
                              alt={result.entryTitle || "Competition result"}
                              loading="lazy"
                              decoding="async"
                              width={getValidImageDimension(result.width)}
                              height={getValidImageDimension(result.height)}
                              sizes="(min-width: 768px) 33vw, 100vw"
                              className="block h-auto w-full object-contain"
                            />
                          </div>
                          <div className="flex items-end justify-between gap-3 p-3">
                            <div className="min-w-0">
                              <CompetitionPlacementBadge place={result.place} className="mb-1.5 text-[10px] uppercase tracking-[0.13em]" />
                              <p className="truncate text-xs text-neutral-200">{result.entryTitle || "Untitled"}</p>
                              <p className="mt-1 truncate text-[10px] text-neutral-500">{result.photographerName || "Unknown photographer"}</p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Edit ${placeLabel(result.place)} result`}
                              onClick={() => onResultEdit(competition.id, result)}
                              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-neutral-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-neutral-400"
                            >
                              <Edit3 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </PaginatedList>
            )}
          </article>
        );
      })}
    </div>
  );
}
