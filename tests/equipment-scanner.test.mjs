import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { default: EquipmentScanner } = await import("../src/components/dashboard/admin/EquipmentScanner.tsx");

const scannerPath = new URL(
  "../src/components/dashboard/admin/EquipmentScanner.tsx",
  import.meta.url,
);
const adminEquipmentPath = new URL(
  "../src/components/dashboard/admin/AdminEquipment.tsx",
  import.meta.url,
);

test("approved-request checkout offers an optional return-time override without enabling walk-up checkout", () => {
  const html = renderToStaticMarkup(createElement(EquipmentScanner, { onCompleted() {} }));
  assert.match(html, /aria-label="Checkout return date and time"/);
  const dateInput = html.match(/<input[^>]*aria-label="Checkout return date and time"[^>]*>/)?.[0] ?? "";
  assert.match(dateInput, /type="datetime-local"/);
  assert.doesNotMatch(dateInput, /required/);
  assert.match(html, /Leave blank to keep the member/);
  assert.doesNotMatch(html, /aria-label="Search members by name or email"/);
});

test("the PPC scanner uses keyboard HID input with an explicit checkout or return mode", async () => {
  const scanner = await readFile(scannerPath, "utf8");

  assert.match(scanner, /type ScanAction = "checkout" \| "return"/);
  assert.match(scanner, /<form[\s\S]*onSubmit=/);
  assert.match(scanner, /inputRef\.current\?\.focus\(\)/);
  assert.match(scanner, /fetchApi\("\/api\/equipment\/scan"/);
  assert.match(scanner, /aria-live="polite"/);
  assert.match(scanner, /Desk mode/);
  assert.match(scanner, /Scan or type an asset tag/);
  assert.doesNotMatch(scanner, /autoFocus/);
  assert.doesNotMatch(scanner, /NETUM setup/);
  assert.doesNotMatch(scanner, /Code 128 label values/);
  assert.doesNotMatch(scanner, /Enter suffix/);
  assert.doesNotMatch(scanner, /navigator\.bluetooth|requestDevice/);
});

test("scanner results keep the selected mode so duplicate scans cannot reverse an action", async () => {
  const scanner = await readFile(scannerPath, "utf8");

  assert.match(scanner, /body:\s*JSON\.stringify\(\{\s*action,\s*barcode/);
  assert.match(scanner, /setBarcode\(""\)/);
  assert.doesNotMatch(scanner, /setAction\(action === "checkout" \? "return"/);
});

test("checkout supports an approved request or an explicit walk-up borrower and due date", async () => {
  const scanner = await readFile(scannerPath, "utf8");

  assert.match(scanner, /Walk-up checkout/);
  assert.match(scanner, /Search members by name or email/);
  assert.match(scanner, /type="datetime-local"/);
  assert.match(scanner, /borrowerId/);
  assert.match(scanner, /dueDate/);
  assert.match(scanner, /direct_checkout_details_required/);
  assert.match(scanner, /\/api\/equipment\/scan\?search=/);
});

test("the admin equipment page exposes the scan station and refreshes after a scan", async () => {
  const adminEquipment = await readFile(adminEquipmentPath, "utf8");

  assert.match(adminEquipment, /import EquipmentScanner/);
  assert.match(adminEquipment, /type View = "scanner" \| "ppc" \| "loans" \| "history"/);
  assert.match(adminEquipment, />Scan Station</);
  assert.match(adminEquipment, /<EquipmentScanner[\s\S]*onCompleted=\{refresh\}/);
  assert.match(adminEquipment, /aria-label="Clear equipment history search"/);
  assert.match(adminEquipment, /aria-label="Dismiss equipment error"/);
  assert.match(adminEquipment, /aria-label="Dismiss equipment success message"/);
  assert.match(adminEquipment, /aria-label="Clear equipment search"/);
  assert.doesNotMatch(adminEquipment, /<EquipmentScanner\s+items=/);
});
