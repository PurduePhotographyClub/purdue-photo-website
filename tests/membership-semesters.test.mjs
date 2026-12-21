import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { buildAdminMembersUrl } from "../src/lib/admin-members.ts";
import { buildAdminReceiptsUrl, formatReceiptPurchaseDate, normalizeAdminReceiptsPage } from "../src/lib/admin-receipts.ts";
import {
  buildAdminKeysUrl,
  readMembershipTermDraft,
  toMembershipTermDraft,
} from "../src/lib/membership-terms.ts";

const fall = {
  id: "fall-2026",
  label: "Fall 2026",
  startsAt: "2026-08-01T04:00:00.000Z",
  endsAt: "2026-12-31T23:59:59.000Z",
  salesStartAt: "2026-07-01T04:00:00.000Z",
  salesEndAt: "2026-12-31T23:59:59.000Z",
  published: true,
};

test("semester editors round trip the Indianapolis cutoff and preserve issued instants", () => {
  const draft = toMembershipTermDraft(fall);
  assert.equal(draft.endsAt, "2026-12-31T18:59:59");
  assert.equal(draft.startsAt, "2026-08-01T00:00:00");
  assert.deepEqual(readMembershipTermDraft(draft, fall), { term: fall });
});

test("semester editors reject missing labels, reversed access dates, and spring-forward gaps", () => {
  const draft = toMembershipTermDraft(fall);
  assert.match(readMembershipTermDraft({ ...draft, label: "" }).error, /name/i);
  assert.match(readMembershipTermDraft({ ...draft, endsAt: draft.startsAt }).error, /end/i);
  assert.match(readMembershipTermDraft({ ...draft, startsAt: "2027-03-14T02:30" }).error, /Indianapolis/i);
});

test("all staff list requests preserve semester filters at the API boundary", () => {
  const members = new URL(buildAdminMembersUrl({ page: 1, termId: "fall-2026", tier: "facilities" }), "https://test.local");
  assert.equal(members.searchParams.get("term_id"), "fall-2026");
  assert.equal(members.searchParams.get("tier"), "facilities");
  const receipts = new URL(buildAdminReceiptsUrl({
    delivery: "all", direction: "desc", kind: "all", page: 1, sort: "purchased_at",
    status: "all", termId: "unassigned", tier: "all", visibility: "active",
  }), "https://test.local");
  assert.equal(receipts.searchParams.get("term_id"), "unassigned");
  assert.equal(receipts.searchParams.get("sort"), "purchased_at");
  assert.equal(buildAdminKeysUrl("fall-2026"), "/api/admin/keys?term_id=fall-2026");
  assert.equal(buildAdminKeysUrl("all"), "/api/admin/keys");
});

test("receipt rows keep assigned term and the recovery flag", () => {
  const { receipts } = normalizeAdminReceiptsPage({ receipts: [{
    id: "receipt-1", kind: "membership", status: "manual_review",
    termId: "fall-2026", termLabel: "Fall 2026", canAssignTerm: true,
  }] }, "/api/admin/receipts");
  assert.equal(receipts[0].termId, "fall-2026");
  assert.equal(receipts[0].termLabel, "Fall 2026");
  assert.equal(receipts[0].canAssignTerm, true);
});

test("member history stays on the staff page and is removed from dashboard home", async () => {
  const [dashboard, staffHistory] = await Promise.all([
    readFile(new URL("../src/pages/dashboard/index.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/dashboard/admin/members/[id]/history.astro", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(dashboard, /MembershipHistory|\/api\/membership\/history/);
  assert.match(staffHistory, /\/api\/admin\/members\/.*\/history/);
});

test("date-only receipt metadata preserves the club calendar date", () => {
  const timestamp = "2027-01-01T00:00:00.000Z";
  assert.equal(formatReceiptPurchaseDate(timestamp, "club_date"), "1/1/2027");
  assert.equal(formatReceiptPurchaseDate(timestamp, "document_date"), "1/1/2027");
  assert.match(formatReceiptPurchaseDate(timestamp, "instant"), /Dec 31, 2026/);
});

test("staff grants send a term and the website drops expired fallback session access at the cutoff", async () => {
  const [grant, middleware] = await Promise.all([
    readFile(new URL("../src/components/dashboard/admin/AdminMemberGrantDialog.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/middleware.ts", import.meta.url), "utf8"),
  ]);
  assert.match(grant, /JSON\.stringify\(\{ tier, membershipTermId \}\)/);
  assert.match(middleware, /new Date\(user\.membershipExpiresAt\) <= new Date\(\)/);
  assert.match(middleware, /tier: null, membershipExpiresAt: null, activatedAt: null/);
});
