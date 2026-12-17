import useSWR from "swr";

import { fetchJson, PUBLIC_API_SWR_OPTIONS } from "@/lib/http";
import { formatMembershipDate, type MembershipHistoryEntry } from "@/lib/membership-terms";

const TIER_LABELS: Record<string, string> = {
  facilities: "Facilities",
  member: "Member",
};

const ACTION_LABELS: Record<string, string> = {
  activated: "Activated",
  assigned: "Assigned",
  expired: "Expired",
  imported: "Imported",
  renewed: "Renewed",
  revoked: "Revoked",
  updated: "Updated",
  upgraded: "Upgraded",
};

export default function MembershipHistory({ endpoint }: { endpoint: string }) {
  const { data, error, isLoading, mutate } = useSWR<{ history: MembershipHistoryEntry[] }>(
    endpoint,
    fetchJson,
    { ...PUBLIC_API_SWR_OPTIONS, keepPreviousData: false },
  );
  const entries = data?.history ?? [];

  return (
    <section aria-busy={isLoading} className="border border-neutral-800">
      <h2 className="border-b border-neutral-800 px-4 py-3 text-sm text-neutral-100">Membership history</h2>
      {error ? (
        <div className="flex flex-wrap items-center gap-x-4 px-4 py-3">
          <p role="alert" className="text-xs text-red-300">Could not load membership history.</p>
          <button type="button" className="min-h-11 text-xs text-neutral-300 underline" onClick={() => void mutate()}>
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <p role="status" className="px-4 py-4 text-xs text-neutral-400">Loading membership history</p>
      ) : entries.length === 0 ? (
        <p className="px-4 py-4 text-xs text-neutral-400">No membership activity has been recorded.</p>
      ) : (
        <ol className="divide-y divide-neutral-800">
          {entries.map((entry) => {
            const start = formatMembershipDate(entry.startsAt);
            const end = formatMembershipDate(entry.endsAt);
            return (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3">
                <div>
                  <p className="text-xs text-neutral-200">
                    {entry.termLabel || "Semester unassigned"}
                    {entry.tier ? ` · ${TIER_LABELS[entry.tier] ?? entry.tier}` : ""}
                  </p>
                  {(start || end) && (
                    <p className="mt-1.5 text-xs text-neutral-400">
                      {start && end ? `${start} to ${end}` : start || `Ends ${end}`}
                    </p>
                  )}
                </div>
                <p className="text-xs text-neutral-300">
                  {ACTION_LABELS[entry.action] ?? entry.action.replaceAll("_", " ")}
                  {" · "}
                  <time dateTime={entry.occurredAt}>{formatMembershipDate(entry.occurredAt)}</time>
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
