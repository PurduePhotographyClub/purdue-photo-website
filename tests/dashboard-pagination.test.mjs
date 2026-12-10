import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DASHBOARD_PAGE_SIZE, getDashboardPage, getDashboardPageNumbers } from "../src/lib/dashboard-pagination.ts";
const { default: DashboardPagination } = await import("../src/components/dashboard/DashboardPagination.tsx");
const { default: PaginatedList } = await import("../src/components/dashboard/PaginatedList.tsx");

test("dashboard pages show ten records without dropping or changing records", () => {
  const items = Array.from({ length: 23 }, (_, id) => Object.freeze({ id }));
  Object.freeze(items);
  assert.equal(DASHBOARD_PAGE_SIZE, 10);
  const pages = [1, 2, 3].map(page => getDashboardPage(items, page));
  assert.deepEqual(pages.map(page => page.items.length), [10, 10, 3]);
  assert.deepEqual(pages.flatMap(page => page.items), items);
  assert.equal(pages[2].totalItems, 23);
  assert.equal(pages[2].totalPages, 3);
});

test("dashboard pages clamp stale pages after deletion and handle empty and invalid input", () => {
  const items = Array.from({ length: 11 }, (_, id) => id);
  assert.equal(getDashboardPage(items, 999).page, 2);
  assert.equal(getDashboardPage(items.slice(0, 10), 2).page, 1);
  for (const page of [-1, 0, NaN, Infinity]) assert.equal(getDashboardPage(items, page).page, 1);
  assert.deepEqual(getDashboardPage([], 9), { items: [], page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  assert.deepEqual(getDashboardPageNumbers(5, 100), [1, 4, 5, 6, 100]);
});

test("shared pager announces the item range, current page, and disabled boundaries", () => {
  const render = (page, disabled = false) => renderToStaticMarkup(createElement(DashboardPagination, {
    ariaLabel: "Studio requests pagination", page, pageSize: 10, totalItems: 23, totalPages: 3, disabled, onPageChange() {},
  }));
  const first = render(1);
  assert.match(first, /<nav aria-label="Studio requests pagination"/);
  assert.match(first, /aria-live="polite"/);
  assert.match(first, /1–10 of 23/);
  assert.match(first, /aria-current="page"/);
  assert.match(first, /<button[^>]*disabled=""[^>]*>Previous/);
  assert.match(render(3), /21–23 of 23/);
  assert.match(render(3), /<button[^>]*disabled=""[^>]*>Next/);
  assert.equal((render(2, true).match(/disabled=""/g) ?? []).length, 5);
});

test("client listings render only their first ten records and use the shared pager", () => {
  const html = renderToStaticMarkup(createElement(PaginatedList, {
    label: "Film requests", items: Array.from({ length: 12 }, (_, id) => id),
    children: items => createElement("ul", null, items.map(id => createElement("li", { key: id }, `Record ${id}`))),
  }));
  assert.equal((html.match(/<li>/g) ?? []).length, 10);
  assert.doesNotMatch(html, /Record 10</);
  assert.match(html, /Film requests pagination/);
  assert.match(html, /1–10 of 12/);
});
