import { useState, type FormEvent } from "react";

import { fetchJson } from "@/lib/http";
import type { MembershipTerm } from "@/lib/membership-terms";

export default function ReceiptSemesterRecovery({
  assignedTermId, receiptId, terms, onAssigned,
}: {
  assignedTermId: string | null;
  receiptId: string;
  terms: MembershipTerm[];
  onAssigned: () => Promise<void>;
}) {
  const [selection, setSelection] = useState("");
  const termId = assignedTermId ?? selection;
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [openedAt] = useState(() => new Date().toISOString());
  const eligible = terms.filter((term) => term.published && term.endsAt > openedAt);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!termId || saving) return;
    setSaving(true);
    setError("");
    try {
      await fetchJson("/api/admin/receipts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptId, termId }),
      });
      await onAssigned();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not resume receipt fulfillment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-3 border-t border-neutral-800 pt-3" onSubmit={handleSubmit}>
      {assignedTermId || eligible.length ? (
        <div className="flex flex-wrap items-end gap-2">
          {!assignedTermId && <label className="text-xs text-neutral-300">
            Assign semester
            <select className="mt-1 block min-h-11 border border-neutral-800 bg-neutral-950 px-3 text-xs text-neutral-200" disabled={saving} value={termId} onChange={(event) => setSelection(event.target.value)} required>
              <option value="">Select a semester</option>
              {eligible.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}
            </select>
          </label>}
          <button className="min-h-11 border border-neutral-700 px-3 text-xs text-neutral-200 hover:border-neutral-400 disabled:opacity-50" disabled={saving || !termId} type="submit">
            {saving ? "Resuming…" : assignedTermId ? "Retry delivery" : "Assign and resume fulfillment"}
          </button>
        </div>
      ) : (
        <p className="text-xs text-neutral-400">Publish a semester with a future access cutoff to resume fulfillment.</p>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
    </form>
  );
}
