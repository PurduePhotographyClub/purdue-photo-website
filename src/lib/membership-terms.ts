import { CLUB_TIME_ZONE, clubDateTimeInputToUtcIso, toClubDateTimeLocalValue } from "./club-time.ts";

export interface MembershipTerm {
  id: string;
  label: string;
  startsAt: string;
  endsAt: string;
  salesStartAt: string;
  salesEndAt: string;
  published: boolean;
}

export interface MembershipHistoryEntry {
  id: string;
  termId: string | null;
  termLabel: string | null;
  tier: string | null;
  action: string;
  occurredAt: string;
  startsAt: string | null;
  endsAt: string | null;
  source: string | null;
}

export type MembershipTermDraft = Omit<MembershipTerm, "id">;

const clubDateTime = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: CLUB_TIME_ZONE,
  timeZoneName: "short",
});

function toClubInput(value?: string) {
  const date = new Date(value || "");
  return Number.isNaN(date.getTime()) ? "" : toClubDateTimeLocalValue(date, true);
}

export function formatMembershipDate(value: string | null | undefined) {
  const date = new Date(value || "");
  return Number.isNaN(date.getTime()) ? "" : clubDateTime.format(date);
}

export function toMembershipTermDraft(term?: MembershipTerm): MembershipTermDraft {
  return {
    label: term?.label ?? "",
    startsAt: toClubInput(term?.startsAt),
    endsAt: toClubInput(term?.endsAt),
    salesStartAt: toClubInput(term?.salesStartAt),
    salesEndAt: toClubInput(term?.salesEndAt),
    published: term?.published ?? false,
  };
}

export function readMembershipTermDraft(draft: MembershipTermDraft, original?: MembershipTerm) {
  const label = draft.label.trim();
  if (!label) return { error: "Enter a semester name." };

  const readDate = (key: "startsAt" | "endsAt" | "salesStartAt" | "salesEndAt") =>
    original && draft[key] === toClubInput(original[key])
      ? original[key]
      : clubDateTimeInputToUtcIso(draft[key]);

  const startsAt = readDate("startsAt");
  const endsAt = readDate("endsAt");
  const salesStartAt = readDate("salesStartAt");
  const salesEndAt = readDate("salesEndAt");
  if (!startsAt || !endsAt || !salesStartAt || !salesEndAt) {
    return { error: "Enter valid Indianapolis dates and times." };
  }
  if (startsAt >= endsAt) return { error: "Access must end after it starts." };
  if (salesStartAt >= salesEndAt || salesEndAt > endsAt) {
    return { error: "Sales must end after they open and by the access cutoff." };
  }

  return {
    term: {
      ...(original ? { id: original.id } : {}),
      label, startsAt, endsAt, salesStartAt, salesEndAt, published: draft.published,
    },
  };
}

export function buildAdminKeysUrl(termId: string) {
  return termId === "all" || !termId
    ? "/api/admin/keys"
    : `/api/admin/keys?${new URLSearchParams({ term_id: termId })}`;
}
