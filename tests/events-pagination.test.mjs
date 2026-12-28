import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SWRConfig } from "swr";

const { default: EventList } = await import("../src/components/events/EventList.tsx");
const { default: EventsPage } = await import("../src/components/EventsPage.tsx");
const eventRows = (count, year, prefix) => Array.from({ length: count }, (_, index) => ({
  id: `${prefix}-${index}`,
  title: `${prefix} ${String(index + 1).padStart(2, "0")}`,
  date: `${year}-10-${String(index + 1).padStart(2, "0")}T18:00:00Z`,
  endsAt: `${year}-10-${String(index + 1).padStart(2, "0")}T20:00:00Z`,
}));

test("event lists limit cards to ten and reuse the dashboard's accessible pagination", () => {
  const events = eventRows(12, 2026, "Archive");
  const html = renderToStaticMarkup(createElement(EventList, {
    events, title: "Past Events",
    children: (items, startIndex) => createElement("ul", null, items.map((event, index) => createElement("li", { key: event.id }, `${startIndex + index + 1}: ${event.title}`))),
  }));
  assert.equal((html.match(/<li>/g) ?? []).length, 10);
  assert.match(html, /1: Archive 01/);
  assert.doesNotMatch(html, /Archive 11/);
  assert.match(html, /<nav aria-label="Past Events pagination"/);
  assert.match(html, /Page 1 of 2/);
  assert.match(html, /1–10 of 12/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Previous/);
  assert.match(html, /<select[^>]*aria-label="Past Events semester"/);
  assert.match(html, /All semesters/);
  assert.match(html, /Fall 2026/);
});

test("semester categories include each available half-year and preserve event text", () => {
  const events = [...eventRows(1, 2026, "Fall photo walk"), { id: "spring", title: "Spring critique", date: "2027-06-30" }];
  const html = renderToStaticMarkup(createElement(EventList, {
    events, title: "Upcoming Events", children: (items) => createElement("div", null, items.map((event) => createElement("p", { key: event.id }, event.title))),
  }));
  assert.ok(html.indexOf("Spring 2027") < html.indexOf("Fall 2026"));
  assert.match(html, /Fall photo walk 01/);
  assert.match(html, /Spring critique/);
});

test("the events page paginates upcoming and past cards independently", () => {
  const rows = [...eventRows(12, 2000, "Past event"), ...eventRows(12, 2099, "Future event")];
  const html = renderToStaticMarkup(createElement(SWRConfig, {
    value: { provider: () => new Map(), fallback: { "/api/events?limit=100&include=photo-summary": rows }, isPaused: () => true },
  }, createElement(EventsPage)));
  assert.equal((html.match(/<article\b/g) ?? []).length, 20);
  assert.match(html, /aria-label="Upcoming Events pagination"/);
  assert.match(html, /aria-label="Past Events pagination"/);
  assert.match(html, /Future event 01/);
  assert.doesNotMatch(html, /Future event 11/);
  assert.match(html, /Past event 12/);
  assert.doesNotMatch(html, /Past event 01/);
});
