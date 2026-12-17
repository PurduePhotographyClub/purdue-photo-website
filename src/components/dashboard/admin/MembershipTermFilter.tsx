import useSWR from "swr";

import { fetchJson, PUBLIC_API_SWR_OPTIONS } from "@/lib/http";
import type { MembershipTerm } from "@/lib/membership-terms";

export const MEMBERSHIP_TERMS_URL = "/api/admin/membership/terms";

export function useMembershipTerms() {
  const result = useSWR<{ terms: MembershipTerm[] }>(
    MEMBERSHIP_TERMS_URL,
    fetchJson,
    PUBLIC_API_SWR_OPTIONS,
  );
  return { ...result, terms: result.data?.terms ?? [] };
}

interface MembershipTermFilterProps {
  className: string;
  label: string;
  onChange: (termId: string) => void;
  terms: readonly MembershipTerm[];
  value: string;
  includeUnassigned?: boolean;
  allLabel?: string;
}

export default function MembershipTermFilter({
  className, label, onChange, terms, value, includeUnassigned = false, allLabel = "All semesters",
}: MembershipTermFilterProps) {
  return (
    <select aria-label={label} className={className} onChange={(event) => onChange(event.target.value)} value={value}>
      <option value="all">{allLabel}</option>
      {terms.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}
      {includeUnassigned && <option value="unassigned">Unassigned semester</option>}
    </select>
  );
}
