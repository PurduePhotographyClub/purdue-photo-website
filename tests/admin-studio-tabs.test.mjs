import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { default: AdminStudioTabs } = await import("../src/components/dashboard/admin/AdminStudioTabs.tsx");

function renderTabs(activeTab) {
  return renderToStaticMarkup(createElement(AdminStudioTabs, {
    activeTab,
    counts: { pending: 0, approved: 2, resolved: 13 },
    onTabChange() {},
  }));
}

test("admin Studio exposes three labelled tabs with request counts and one keyboard stop", () => {
  const html = renderTabs("pending");
  assert.match(html, /role="tablist" aria-label="Studio requests"/);
  assert.equal((html.match(/role="tab"/g) ?? []).length, 3);
  assert.match(html, /Pending Requests \(0\)/);
  assert.match(html, /Approved Upcoming \(2\)/);
  assert.match(html, /Resolved \(13\)/);
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 1);
  assert.equal((html.match(/tabindex="-1"/g) ?? []).length, 2);
  assert.equal((html.match(/aria-controls="admin-studio-active-panel"/g) ?? []).length, 3);
});

test("each Studio section can be selected with matching selected and focus states", () => {
  for (const tab of ["pending", "approved", "resolved"]) {
    const html = renderTabs(tab);
    assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1);
    assert.match(html, new RegExp(`id="admin-studio-tab-${tab}"[^>]*aria-selected="true"[^>]*tabindex="0"`));
    assert.equal((html.match(/aria-selected="false"/g) ?? []).length, 2);
  }
});
