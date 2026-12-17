import { useState, type FormEvent } from "react";

import ModalDialog from "@/components/ModalDialog";
import type { AdminMember } from "@/lib/admin-members";
import { fetchJson } from "@/lib/http";
import { formatMembershipDate, type MembershipTerm } from "@/lib/membership-terms";

const CONTROL = "min-h-11 border border-neutral-800 bg-neutral-950 px-3 text-xs text-neutral-200 focus:border-neutral-500 disabled:opacity-50";

export default function AdminMemberGrantDialog({
  member, terms, onClose, onGranted,
}: {
  member: AdminMember;
  terms: MembershipTerm[];
  onClose: () => void;
  onGranted: () => Promise<void>;
}) {
  const [now] = useState(() => new Date().toISOString());
  const [tier, setTier] = useState<"member" | "facilities">("member");
  const [membershipTermId, setMembershipTermId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const eligible = terms.filter((term) => term.published && term.startsAt <= now && term.endsAt > now);
  const selectedTerm = eligible.find((term) => term.id === membershipTermId);

  async function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !selectedTerm) return;
    setSaving(true);
    setError("");
    try {
      await fetchJson(`/api/admin/members/${encodeURIComponent(member.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, membershipTermId }),
      });
      await onGranted();
    } catch (grantError) {
      setError(grantError instanceof Error ? grantError.message : "Could not save membership.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalDialog ariaLabel={`Grant membership to ${member.name}`} onClose={onClose} preventClose={saving}>
      <div className="flex min-h-dvh items-center justify-center bg-black/80 p-4">
        <form onSubmit={grant} className="w-full max-w-sm space-y-4 border border-neutral-800 bg-neutral-950 p-4">
          <h2 className="text-sm text-neutral-100">Grant membership to {member.name}</h2>
          {eligible.length ? (
            <fieldset disabled={saving} className="grid gap-3">
              <label className="grid gap-1 text-xs text-neutral-300">
                Semester
                <select className={CONTROL} value={membershipTermId} onChange={(event) => setMembershipTermId(event.target.value)} required>
                  <option value="">Choose an active semester</option>
                  {eligible.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs text-neutral-300">
                Tier
                <select className={CONTROL} value={tier} onChange={(event) => setTier(event.target.value === "facilities" ? "facilities" : "member")}>
                  <option value="member">Member</option>
                  <option value="facilities">Facilities</option>
                </select>
              </label>
            </fieldset>
          ) : (
            <p className="text-xs text-neutral-400">No published semester is currently active.</p>
          )}
          {selectedTerm && (
            <p className="text-xs text-neutral-400">Access ends {formatMembershipDate(selectedTerm.endsAt)}.</p>
          )}
          {tier === "facilities" && (
            <p className="text-xs text-neutral-400">Facilities requires an active Member tier in this semester.</p>
          )}
          {error && <p className="text-xs text-red-300" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving || !selectedTerm} className={CONTROL}>{saving ? "Saving…" : "Grant access"}</button>
            <button type="button" disabled={saving} onClick={onClose} className={CONTROL}>Cancel</button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
