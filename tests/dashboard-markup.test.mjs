import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "@typescript/typescript6";

async function readJsxElements(path) {
  const text = await readFile(new URL(path, import.meta.url), "utf8");
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const elements = [];
  const visit = node => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) elements.push(node);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return elements;
}

function attribute(element, name) {
  return element.attributes.properties.find(property => ts.isJsxAttribute(property) && property.name.getText() === name);
}

const gallery = await readJsxElements("../src/components/dashboard/GalleryManager.tsx");
const competitions = await readJsxElements("../src/components/dashboard/CompetitionsDashboard.tsx");

test("gallery name visibility exposes a switch with its checked state", () => {
  const switches = gallery.filter(element => attribute(element, "role")?.initializer?.text === "switch");
  assert.equal(switches.length, 1);
  assert.equal(switches[0].tagName.getText(), "button");
  assert.ok(attribute(switches[0], "aria-checked"));
  assert.ok(attribute(switches[0], "data-gallery-name-switch"));
});

test("gallery pin styling belongs to the interactive control", () => {
  const pins = gallery.filter(element => attribute(element, "data-gallery-pin"));
  assert.equal(pins.length, 1);
  assert.equal(pins[0].tagName.getText(), "button");
});

test("competition pagination stays outside competition links", () => {
  const pagers = competitions.filter(element => element.tagName.getText() === "DashboardPagination");
  assert.equal(pagers.length, 1);
  for (let parent = pagers[0].parent; parent; parent = parent.parent) {
    if (ts.isJsxElement(parent)) assert.notEqual(parent.openingElement.tagName.getText(), "a");
  }
});

test("passkey creation has a heading and space below the saved passkey pager", async () => {
  const settings = await readJsxElements("../src/components/dashboard/SettingsPanel.tsx");
  const pager = settings.find(element =>
    element.tagName.getText() === "PaginatedList" && attribute(element, "label")?.initializer?.text === "Passkeys",
  );
  const nameInput = settings.find(element =>
    attribute(element, "aria-label")?.initializer?.text === "Passkey name",
  );
  assert.ok(pager);
  assert.ok(nameInput);
  const form = nameInput.parent;
  assert.ok(ts.isJsxElement(form));
  assert.match(attribute(form.openingElement, "className")?.initializer?.text ?? "", /\bmt-6\b/);
  assert.ok(form.getStart() > pager.getEnd());
  const heading = form.children.find(child => ts.isJsxElement(child) && child.openingElement.tagName.getText() === "h3");
  assert.equal(heading?.children[0]?.getText().trim(), "Add a passkey");
});
