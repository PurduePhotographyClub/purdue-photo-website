import { useState } from "react";
import useSWR from "swr";

import { fetchJson, SCHEDULE_SWR_OPTIONS } from "@/lib/http";
import { formatMembershipDate } from "@/lib/membership-terms";

interface RoleSyncSummary {
  queued: number;
  retrying: number;
  synced: number;
  missing: number;
  blocked: number;
  oldestPendingAt: string | null;
}

const ROLE_SYNC_URL = "/api/admin/membership/role-sync";
const COUNTS = [
  ["queued", "Queued"],
  ["retrying", "Retrying"],
  ["synced", "Synced"],
  ["missing", "Outside server"],
  ["blocked", "Blocked"],
] as const;

export default function AdminMembershipRoleSync() {
  const { data, error, isLoading, mutate } = useSWR<RoleSyncSummary>(
    ROLE_SYNC_URL,
    fetchJson,
    { ...SCHEDULE_SWR_OPTIONS, refreshInterval: 60_000 },
  );
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  async function retryBlocked() {
    setPending(true);
    setActionError("");
    setNotice("");
    try {
      const { retried } = await fetchJson<{ retried: number }>(ROLE_SYNC_URL, { method: "POST" });
      setNotice(`${retried} Discord role update${retried === 1 ? "" : "s"} queued again.`);
      await mutate();
    } catch (retryError) {
      setActionError(retryError instanceof Error ? retryError.message : "Could not retry blocked role updates.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-busy={isLoading} className="mb-8 border border-neutral-800 px-4 py-3">
      <h2 className="text-sm text-neutral-100">Discord membership role sync</h2>
      {error && <p className="mt-2 text-xs text-red-300" role="alert">Could not load Discord role sync status.</p>}
      {isLoading && <p className="mt-2 text-xs text-neutral-400" role="status">Loading role sync status</p>}
      {data && (
        <>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {COUNTS.map(([key, label]) => (
              <div key={key} className="text-xs">
                <dt className="text-neutral-400">{label}</dt>
                <dd className="mt-1 text-neutral-100">{data[key]}</dd>
              </div>
            ))}
          </dl>
          {data.oldestPendingAt && (
            <p className="mt-3 text-xs text-neutral-400">Oldest pending since {formatMembershipDate(data.oldestPendingAt)}</p>
          )}
          {data.blocked > 0 && (
            <button type="button" disabled={pending} className="mt-3 min-h-11 border border-neutral-700 px-3 text-xs text-neutral-200 hover:border-neutral-400 disabled:opacity-50" onClick={() => void retryBlocked()}>
              {pending ? "Queueing…" : "Retry blocked updates"}
            </button>
          )}
        </>
      )}
      {notice && <p role="status" className="mt-2 text-xs text-emerald-300">{notice}</p>}
      {actionError && <p role="alert" className="mt-2 text-xs text-red-300">{actionError}</p>}
    </section>
  );
}
