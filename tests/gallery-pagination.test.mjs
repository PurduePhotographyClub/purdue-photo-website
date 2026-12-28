import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { GalleryPagination } = await import("../src/components/Gallery.tsx");
const sharedPagerSource = await readFile(new URL("../src/components/dashboard/DashboardPagination.tsx", import.meta.url), "utf8");

const gallerySource = await readFile(
  new URL("../src/components/Gallery.tsx", import.meta.url),
  "utf8",
);
const homeSource = await readFile(
  new URL("../src/components/Home.tsx", import.meta.url),
  "utf8",
);

test("public gallery uses the dashboard's ten-photo limit for Discover alongside the recent lane", () => {
  assert.match(gallerySource, /const GALLERY_DISCOVERY_PAGE_SIZE = DASHBOARD_PAGE_SIZE;/);
  assert.match(
    gallerySource,
    /\/api\/gallery\?page=\$\{[^}]+\}&per_page=\$\{GALLERY_DISCOVERY_PAGE_SIZE\}/,
  );
  assert.doesNotMatch(
    gallerySource,
    /useSWR<[^>]+>\("\/api\/gallery",/,
    "the public gallery must not retain the unpaginated request",
  );
  assert.match(gallerySource, /photos:\s*[^;\n]+\[\]/);
  assert.match(gallerySource, /meta:\s*\{/);
});

test("public gallery exposes accessible numbered page controls", () => {
  assert.match(gallerySource, /<DashboardPagination/);
  assert.match(gallerySource, /ariaLabel="Gallery pagination"/);
  assert.match(sharedPagerSource, />\s*Previous\s*</);
  assert.match(sharedPagerSource, />\s*Next\s*</);
  assert.match(sharedPagerSource, /aria-current=\{[^}]*["']page["']/);
  assert.match(gallerySource, /page=\{meta\.page\}/);
  assert.match(gallerySource, /totalPages=\{meta\.totalPages\}/);
  assert.match(gallerySource, /onPageChange=\{handlePageChange\}/);
});

test("gallery pagination counts recent and Discover photos without announcing an incorrect item range", () => {
  const render = (page, total = 23) => renderToStaticMarkup(createElement(GalleryPagination, {
    meta: { page, perPage: 10, total, totalPages: 2, hasPreviousPage: page > 1, hasNextPage: page < 2 },
    onPageChange() {},
  }));
  const first = render(1);
  assert.match(first, /<nav aria-label="Gallery pagination"/);
  assert.match(first, /role="status" aria-live="polite"/);
  assert.match(first, /Page 1 of 2/);
  assert.match(first, /23 photos/);
  assert.doesNotMatch(first, /1–10 of 23/);
  assert.match(first, /<button[^>]*disabled=""[^>]*>Previous/);
  assert.match(first, /aria-current="page"/);
  const last = render(2);
  assert.match(last, /Page 2 of 2/);
  assert.match(last, /<button[^>]*disabled=""[^>]*>Next/);
  assert.match(render(1, 1), /1 photo</);
  assert.equal(render(1, 0), "");
});

test("changing the gallery filter returns visitors to the first page", () => {
  assert.match(
    gallerySource,
    /setFilter\([^)]*\)[\s\S]{0,160}setPage\(1\)/,
  );
});

test("homepage gallery preview requests only the first six photos from the paginated API", () => {
  assert.match(homeSource, /\/api\/gallery\?page=1&per_page=6/);
  assert.doesNotMatch(homeSource, /\/api\/gallery\?limit=6/);
  assert.match(homeSource, /galleryPage[^\n]*\.photos|galleryPage\.photos/);
});
