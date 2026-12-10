import assert from "node:assert/strict";
import test from "node:test";
import { initializeDashboardSidebar } from "../src/scripts/dashboard-sidebar.ts";

function createHarness({ desktop = true, collapsed = false, blockedStorage = false } = {}) {
  const nodes = new Map();
  const stored = new Map();
  const events = new Map();
  const doc = {
    documentElement: { dataset: { dashboardSidebarCollapsed: String(collapsed) } },
    activeElement: null,
    getElementById: id => nodes.get(id) ?? null,
    addEventListener: (name, listener) => events.set(name, listener),
  };
  function element(id) {
    const attributes = new Map();
    const classes = new Set();
    const handlers = new Map();
    const node = {
      id, inert: false, textContent: "", attributes, classes,
      classList: { toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); } },
      setAttribute: (name, value) => attributes.set(name, value),
      removeAttribute: name => attributes.delete(name),
      addEventListener: (name, listener) => handlers.set(name, listener),
      click: () => handlers.get("click")?.(),
      focus: () => { doc.activeElement = node; },
      contains: target => target === node || node.children?.includes(target),
      querySelectorAll: () => node.children ?? [],
      getClientRects: () => [1],
    };
    nodes.set(id, node);
    return node;
  }
  for (const id of ["sidebar-toggle", "mobile-menu-open", "mobile-menu-close", "sidebar", "mobile-scrim", "dashboard-main"]) element(id);
  doc.body = element("body");
  const firstLink = element("first-link");
  const lastLink = element("last-link");
  nodes.get("sidebar").children = [firstLink, nodes.get("mobile-menu-close"), lastLink];
  const media = { matches: desktop, addEventListener: (_name, listener) => { media.onChange = listener; } };
  const view = {
    matchMedia: () => media,
    get localStorage() {
      if (blockedStorage) throw new Error("Storage blocked");
      return { setItem: (key, value) => stored.set(key, value) };
    },
  };
  initializeDashboardSidebar(doc, view);
  return {
    nodes, doc, stored, firstLink, lastLink,
    resize(desktop) { media.matches = desktop; media.onChange(); },
    key(key, shiftKey = false) {
      let prevented = false;
      events.get("keydown")({ key, shiftKey, preventDefault() { prevented = true; } });
      return prevented;
    },
  };
}

test("desktop sidebar can be hidden and restored from the persistent toggle", () => {
  const { nodes, doc, stored } = createHarness();
  const toggle = nodes.get("sidebar-toggle");
  assert.equal(toggle.attributes.get("aria-expanded"), "true");
  toggle.click();
  assert.equal(doc.documentElement.dataset.dashboardSidebarCollapsed, "true");
  assert.equal(nodes.get("sidebar").inert, true);
  assert.equal(toggle.attributes.get("aria-label"), "Show sidebar");
  assert.equal(toggle.attributes.get("title"), "Show sidebar");
  assert.equal(stored.get("ppc-dashboard-sidebar-collapsed"), "true");
  toggle.click();
  assert.equal(nodes.get("sidebar").inert, false);
  assert.equal(toggle.attributes.get("aria-label"), "Hide sidebar");
  assert.equal(stored.get("ppc-dashboard-sidebar-collapsed"), "false");
});

test("a saved desktop preference starts with the sidebar hidden", () => {
  const { nodes } = createHarness({ collapsed: true });
  assert.equal(nodes.get("sidebar").attributes.get("aria-hidden"), "true");
  assert.equal(nodes.get("sidebar-toggle").attributes.get("aria-expanded"), "false");
  nodes.get("sidebar-toggle").click();
  assert.equal(nodes.get("sidebar").attributes.get("aria-hidden"), "false");
});

test("mobile menu opens as a dialog and Escape restores focus to its toggle", () => {
  const { nodes, doc, stored, key } = createHarness({ desktop: false });
  assert.equal(nodes.get("sidebar").inert, true);
  nodes.get("mobile-menu-open").click();
  assert.equal(nodes.get("sidebar").attributes.get("role"), "dialog");
  assert.equal(nodes.get("sidebar").attributes.get("aria-modal"), "true");
  assert.equal(nodes.get("dashboard-main").inert, true);
  assert.equal(doc.body.classes.has("ppc-nav-open"), true);
  assert.equal(doc.activeElement.id, "mobile-menu-close");
  assert.equal(stored.size, 0);
  key("Escape");
  assert.equal(nodes.get("sidebar").inert, true);
  assert.equal(nodes.get("dashboard-main").inert, false);
  assert.equal(doc.body.classes.has("ppc-nav-open"), false);
  assert.equal(doc.activeElement.id, "mobile-menu-open");
  assert.equal(nodes.get("mobile-scrim").classes.has("hidden"), true);
});

test("mobile keyboard focus stays in the open menu and either close control dismisses it", () => {
  const { nodes, doc, firstLink, lastLink, key } = createHarness({ desktop: false });
  nodes.get("mobile-menu-open").click();
  lastLink.focus();
  assert.equal(key("Tab"), true);
  assert.equal(doc.activeElement, firstLink);
  assert.equal(key("Tab", true), true);
  assert.equal(doc.activeElement, lastLink);
  nodes.get("mobile-scrim").click();
  assert.equal(nodes.get("sidebar").inert, true);
  nodes.get("mobile-menu-open").click();
  nodes.get("mobile-menu-close").click();
  assert.equal(nodes.get("sidebar").inert, true);
});

test("resizing preserves the desktop preference and closes the mobile overlay", () => {
  const { nodes, resize } = createHarness();
  nodes.get("sidebar-toggle").click();
  resize(false);
  assert.equal(nodes.get("sidebar").inert, true);
  nodes.get("mobile-menu-open").click();
  resize(true);
  assert.equal(nodes.get("sidebar").inert, true);
  assert.equal(nodes.get("dashboard-main").inert, false);
  assert.equal(nodes.get("sidebar-toggle").attributes.get("aria-label"), "Show sidebar");
});

test("blocked browser storage does not prevent hiding the sidebar", () => {
  const { nodes } = createHarness({ blockedStorage: true });
  assert.doesNotThrow(() => nodes.get("sidebar-toggle").click());
  assert.equal(nodes.get("sidebar").inert, true);
});
