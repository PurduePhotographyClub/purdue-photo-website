import { useState, type FormEvent } from "react";

import { fetchJson } from "@/lib/http";
import {
  formatMembershipDate,
  readMembershipTermDraft,
  toMembershipTermDraft,
  type MembershipTerm,
  type MembershipTermDraft,
} from "@/lib/membership-terms";
import { MEMBERSHIP_TERMS_URL, useMembershipTerms } from "./MembershipTermFilter";

const FIELD_CLASS =
  "min-h-11 w-full border border-neutral-800 bg-black/20 px-3 py-2 text-sm text-neutral-200 outline-none focus:border-neutral-500 [color-scheme:dark]";
const ACTION_CLASS =
  "inline-flex min-h-11 items-center border border-neutral-700 px-3 text-xs text-neutral-200 hover:border-neutral-400 focus-visible:outline focus-visible:outline-neutral-400 disabled:opacity-50";

const DATE_FIELDS = [
  ["startsAt", "Access starts"],
  ["endsAt", "Access ends"],
  ["salesStartAt", "Sales open"],
  ["salesEndAt", "Sales close"],
] as const;

export default function AdminMembershipTerms() {
  const { error, isLoading, mutate, terms } = useMembershipTerms();
  const [editing, setEditing] = useState<MembershipTerm | "new" | null>(null);
  const [now] = useState(() => new Date().toISOString());
  const [savedNotice, setSavedNotice] = useState("");
  const current = terms.find((term) => term.published && term.salesStartAt <= now && term.salesEndAt > now);

  async function refreshAfterSave(term: MembershipTerm) {
    setEditing(null);
    setSavedNotice(`${term.label} ${term.published ? "published" : "saved as a draft"}.`);
    await mutate((current) => ({
      terms: [...(current?.terms ?? []).filter((entry) => entry.id !== term.id), term]
        .sort((first, second) => second.startsAt.localeCompare(first.startsAt)),
    }), { revalidate: false });
  }

  return (
    <section className="mb-8 border border-neutral-800">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3">
        <div>
          <h2 className="text-sm text-neutral-100">Membership semesters</h2>
          {!isLoading && !error && (
            <p className="mt-1 text-xs text-neutral-400">
              {current ? `New automatic purchases use ${current.label}.` : "No semester is open for automatic purchases."}
            </p>
          )}
        </div>
        <button className={ACTION_CLASS} disabled={isLoading || !!error} onClick={() => setEditing("new")} type="button">
          Add semester
        </button>
      </header>

      {isLoading && <p role="status" className="px-4 py-4 text-xs text-neutral-400">Loading semesters</p>}
      {error && (
        <div className="flex items-center gap-4 px-4 py-3">
          <p role="alert" className="text-xs text-red-300">Could not load semesters.</p>
          <button className={ACTION_CLASS} onClick={() => void mutate()} type="button">Retry</button>
        </div>
      )}
      {savedNotice && <p className="px-4 pt-3 text-xs text-emerald-300" role="status">{savedNotice}</p>}
      {editing && (
        <TermEditor
          key={editing === "new" ? "new" : editing.id}
          original={editing === "new" ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSaved={refreshAfterSave}
        />
      )}
      {terms.length > 0 && (
        <ul className="divide-y divide-neutral-800">
          {terms.map((term) => (
            <li className="gap-x-4 gap-y-2 px-4 py-3 sm:grid sm:grid-cols-[minmax(9rem,1fr)_2fr_2fr_auto] sm:items-center" key={term.id}>
              <div className="mb-2 sm:mb-0">
                <p className="text-xs text-neutral-100">{term.label}</p>
                <p className="mt-1 text-xs text-neutral-400">{term.published ? "Published" : "Draft"}</p>
                {term.published && (
                  <details className="mt-1 text-xs text-neutral-400">
                    <summary className="cursor-pointer focus-visible:outline focus-visible:outline-neutral-400">Discord semester ID</summary>
                    <code className="mt-1 block select-all break-all text-neutral-300">{term.id}</code>
                  </details>
                )}
              </div>
              <TermWindow label="Access" start={term.startsAt} end={term.endsAt} />
              <TermWindow label="Sales" start={term.salesStartAt} end={term.salesEndAt} />
              {!term.published && (
                <button type="button" className={`${ACTION_CLASS} mt-2 sm:mt-0`} onClick={() => setEditing(term)}>
                  Edit draft
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TermWindow({ label, start, end }: { label: string; start: string; end: string }) {
  return (
    <dl className="mb-2 min-w-0 text-xs sm:mb-0">
      <dt className="text-neutral-300">{label}</dt>
      <dd className="mt-1 text-neutral-400">
        {formatMembershipDate(start)} to {formatMembershipDate(end)}
      </dd>
    </dl>
  );
}

function TermEditor({
  original, onCancel, onSaved,
}: {
  original?: MembershipTerm;
  onCancel: () => void;
  onSaved: (term: MembershipTerm) => Promise<void>;
}) {
  const [draft, setDraft] = useState(() => toMembershipTermDraft(original));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const ready = readMembershipTermDraft(draft, original);

  function change<K extends keyof MembershipTermDraft>(key: K, value: MembershipTermDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!ready.term) {
      setError(ready.error);
      return;
    }

    if (ready.term.published && !window.confirm(`Publish ${ready.term.label}? Its access and sales dates will be locked.`)) return;
    setSaving(true);
    try {
      const { term } = await fetchJson<{ term: MembershipTerm }>(MEMBERSHIP_TERMS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ready.term),
      });
      await onSaved(term);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this semester.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 border-b border-neutral-800 bg-white/[0.02] p-4">
      <fieldset className="space-y-4" disabled={saving}>
        <legend className="mb-2 text-xs text-neutral-200">{original ? "Edit semester draft" : "Add a semester"}</legend>
        <label className="block max-w-sm text-xs text-neutral-300">
          Semester name
          <input className={`${FIELD_CLASS} mt-1`} value={draft.label} onChange={(event) => change("label", event.target.value)} placeholder="Spring 2027" maxLength={80} required />
        </label>
        <p className="text-xs text-neutral-400">Times use Indianapolis time. Keys can be redeemed from the access start.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {DATE_FIELDS.map(([field, label]) => (
            <label className="block text-xs text-neutral-300" key={field}>
              {label}
              <input className={`${FIELD_CLASS} mt-1`} type="datetime-local" step="1" value={draft[field]} onChange={(event) => change(field, event.target.value)} required />
            </label>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-xs text-neutral-200">
          <input checked={draft.published} type="checkbox" onChange={(event) => change("published", event.target.checked)} />
          Publish for automatic purchases and activation keys
        </label>
      </fieldset>
      {draft.published && ready.term && (
        <p className="text-xs text-amber-200">
          Purchases from {formatMembershipDate(ready.term.salesStartAt)} until {formatMembershipDate(ready.term.salesEndAt)} will use this semester. Published dates are locked.
        </p>
      )}
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={ACTION_CLASS} type="submit" disabled={saving}>
          {saving ? "Saving…" : draft.published ? "Publish semester" : "Save draft"}
        </button>
        <button className={ACTION_CLASS} onClick={onCancel} type="button" disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
