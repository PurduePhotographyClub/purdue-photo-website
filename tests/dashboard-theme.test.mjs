import assert from "node:assert/strict";
import test from "node:test";
import { DASHBOARD_THEME_STORAGE_KEY, initializeDashboardTheme, resolveDashboardTheme } from "../src/scripts/dashboard-theme.ts";

function createHarness(theme = "light", blockedStorage = false) {
  const stored = new Map();
  const classes = new Set();
  const buttons = Array.from({ length: 2 }, () => {
    const attributes = new Map();
    let onClick;
    return {
      attributes,
      setAttribute: (name, value) => attributes.set(name, value),
      addEventListener: (_name, listener) => { onClick = listener; },
      click: () => onClick(),
    };
  });
  const doc = {
    documentElement: {
      dataset: { dashboardTheme: theme },
      classList: { toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); } },
    },
    querySelectorAll: () => buttons,
  };
  let onStorage;
  const view = {
    get localStorage() {
      if (blockedStorage) throw new Error("Storage blocked");
      return { setItem: (key, value) => stored.set(key, value) };
    },
    addEventListener: (_name, listener) => { onStorage = listener; },
  };
  initializeDashboardTheme(doc, view);
  return { doc, classes, buttons, stored, storage: event => onStorage(event) };
}

test("dashboard defaults to light mode and accepts a saved dark preference", () => {
  for (const value of [null, undefined, "", "light", "invalid"]) assert.equal(resolveDashboardTheme(value), "light");
  assert.equal(resolveDashboardTheme("dark"), "dark");
  const light = createHarness();
  assert.equal(light.doc.documentElement.dataset.dashboardTheme, "light");
  assert.equal(light.classes.has("dark"), false);
  assert.equal(light.buttons[0].attributes.get("aria-label"), "Switch to dark theme");
  const dark = createHarness("dark");
  assert.equal(dark.classes.has("dark"), true);
  assert.equal(dark.buttons[0].attributes.get("aria-label"), "Switch to light theme");
});

test("either theme control updates both controls and remembers the choice", () => {
  const { buttons, doc, stored, classes } = createHarness();
  buttons[0].click();
  assert.equal(doc.documentElement.dataset.dashboardTheme, "dark");
  assert.equal(classes.has("dark"), true);
  assert.equal(stored.get(DASHBOARD_THEME_STORAGE_KEY), "dark");
  for (const button of buttons) assert.equal(button.attributes.get("title"), "Switch to light theme");
  buttons[1].click();
  assert.equal(doc.documentElement.dataset.dashboardTheme, "light");
  assert.equal(classes.has("dark"), false);
  assert.equal(stored.get(DASHBOARD_THEME_STORAGE_KEY), "light");
});

test("theme controls remain usable when browser storage is blocked", () => {
  const { buttons, doc } = createHarness("light", true);
  assert.doesNotThrow(() => buttons[0].click());
  assert.equal(doc.documentElement.dataset.dashboardTheme, "dark");
});

test("theme changes in another tab synchronize without changing unrelated preferences", () => {
  const { storage, doc } = createHarness();
  storage({ key: "ppc-dashboard-sidebar-collapsed", newValue: "dark" });
  assert.equal(doc.documentElement.dataset.dashboardTheme, "light");
  storage({ key: DASHBOARD_THEME_STORAGE_KEY, newValue: "dark" });
  assert.equal(doc.documentElement.dataset.dashboardTheme, "dark");
  storage({ key: DASHBOARD_THEME_STORAGE_KEY, newValue: null });
  assert.equal(doc.documentElement.dataset.dashboardTheme, "light");
  storage({ key: DASHBOARD_THEME_STORAGE_KEY, newValue: "dark" });
  storage({ key: null, newValue: null });
  assert.equal(doc.documentElement.dataset.dashboardTheme, "light");
});
