import { useState } from "react";
import useSWR from "swr";
import DashboardPagination from "./DashboardPagination";
import { DASHBOARD_PAGE_SIZE } from "@/lib/dashboard-pagination";
import { normalizeCompetitionPageForUrl, type CompetitionPage } from "@/lib/competition-data";
import { ExternalLink, Trophy } from "lucide-react";
import { fetchJson, PUBLIC_API_SWR_OPTIONS } from "@/lib/http";
import { getCompetitionDiscordUrl, STATUS_LABELS } from "@/lib/competition-discord";
import { formatDateOnly } from "@/lib/date-only";

const competitionStatusBadge: Record<string, string> = {
  open: "text-green-400",
  judging: "text-yellow-500",
  closed: "text-neutral-500",
  draft: "text-neutral-700",
};

interface Competition {
  id: string;
  title: string;
  theme: string | null;
  status: "draft" | "open" | "judging" | "closed";
  submissionDeadline: string | null;
  discordForumChannelId: string | null;
}

async function fetchCompetitionPage(url: string) {
  return normalizeCompetitionPageForUrl<Competition>(await fetchJson<unknown>(url), url, DASHBOARD_PAGE_SIZE);
}

export default function CompetitionsDashboard() {
  const [page, setPage] = useState(1);
  const { data, error, isLoading } = useSWR<CompetitionPage<Competition>>(
    `/api/competitions?format=page&page=${page}&per_page=${DASHBOARD_PAGE_SIZE}`,
    fetchCompetitionPage,
    PUBLIC_API_SWR_OPTIONS,
  );
  const competitions = data?.competitions ?? [];


  return (
    <div className="space-y-6">
      <div className="bg-white/[0.02] border border-neutral-800 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-neutral-400">Competition Entries</p>
          <p className="text-xs text-neutral-600 mt-2 max-w-2xl">
            Entries are collected in the Discord competition channel. After winners are decided, admins publish the final results on the competitions page.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p role="status" className="text-xs text-neutral-500">Loading competitions…</p>
      ) : error ? (
        <p role="alert" className="text-xs text-red-400">Failed to load competitions. Please refresh the page.</p>
      ) : competitions.length === 0 ? (
        <p className="text-xs text-neutral-600">No competitions available.</p>
      ) : (
        <div className="space-y-3">
          {competitions.map((comp) => {
            const discordForumUrl = getCompetitionDiscordUrl(comp.discordForumChannelId);
            return (
            <div key={comp.id} className="bg-white/[0.02] border border-neutral-800 p-5">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <h3 className="text-sm text-neutral-200">{comp.title}</h3>
                  {comp.theme && (
                    <p className="text-[10px] tracking-wider text-neutral-500 mt-0.5">Theme: {comp.theme}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 mt-3">
                    <span className={`text-[10px] tracking-wider capitalize ${competitionStatusBadge[comp.status] || "text-neutral-500"}`}>
                      {STATUS_LABELS[comp.status]}
                    </span>
                    {comp.submissionDeadline && (
                      <span className="text-[10px] text-neutral-600">
                        Deadline: {formatDateOnly(comp.submissionDeadline)}
                      </span>
                    )}
                  </div>
                </div>
                {(comp.status === "open" || comp.status === "judging") && discordForumUrl ? (
                  <a
                    href={discordForumUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 bg-white px-5 text-[10px] uppercase tracking-[0.15em] text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white md:w-auto"
                  >
                    {comp.status === "judging" ? "Vote on Discord" : "Enter on Discord"} <ExternalLink size={12} />
                  </a>
                ) : comp.status === "closed" ? (
                  <a
                    href="/competitions"
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 border border-neutral-800 px-4 text-[10px] uppercase tracking-[0.15em] text-neutral-400 transition-colors hover:border-neutral-600 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-neutral-400 md:w-auto"
                  >
                    Results <Trophy size={12} />
      {data && !error && (
        <DashboardPagination
          ariaLabel="Member competition pagination"
          disabled={isLoading}
          page={data.meta.page}
          pageSize={data.meta.perPage}
          totalItems={data.meta.total}
          totalPages={data.meta.totalPages}
          onPageChange={setPage}
        />
      )}
                  </a>
                ) : null}
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
