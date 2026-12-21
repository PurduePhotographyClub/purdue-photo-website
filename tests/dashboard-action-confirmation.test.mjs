import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "@typescript/typescript6";
import { LOAN_ACTION_CONFIRMATIONS } from "../src/lib/equipment.ts";

const competitionFile = "admin/competitions/useAdminCompetitions.ts";

async function getHandler(file, name, globals) {
  const url = new URL(`../src/components/dashboard/${file}`, import.meta.url);
  const source = ts.createSourceFile(file, await readFile(url, "utf8"), ts.ScriptTarget.Latest, true);
  const find = (node) => ts.isVariableDeclaration(node) && node.name.getText() === name
    ? node.initializer
    : ts.forEachChild(node, find);
  const handler = find(source);
  assert.ok(handler, `${file} declares ${name}`);
  const { outputText } = ts.transpileModule(`const handler = ${handler.getText()};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  });
  return Function(...Object.keys(globals), `${outputText}\nreturn handler;`)(...Object.values(globals));
}

test("each competition stage identifies its effect and only updates after confirmation", async () => {
  const requests = [];
  const prompts = [];
  let confirmed = false;
  const advanceStatus = await getHandler(competitionFile, "advanceStatus", {
    window: { confirm(message) { prompts.push(message); return confirmed; } },
    fetchApi: async (url, options) => {
      requests.push({ url, status: JSON.parse(options.body).status });
      return { ok: true };
    },
    setGeneralError() {},
    setSuccess() {},
    refreshCompetitions() {},
  });

  const competition = { id: "photo-challenge", title: "Winter Light" };
  for (const [nextStatus, text] of [["open", /accept entries/i], ["judging", /close entries.*open voting/is], ["closed", /close voting/i]]) {
    const count = requests.length;
    confirmed = false;
    await advanceStatus(competition, nextStatus);
    assert.equal(requests.length, count);
    assert.match(prompts.at(-1) ?? "", /Winter Light/);
    assert.match(prompts.at(-1) ?? "", text);

    confirmed = true;
    await advanceStatus(competition, nextStatus);
    assert.deepEqual(requests.at(-1), { url: "/api/competitions/photo-challenge", status: nextStatus });
  }
});

test("cancelling security, access, booking, and photo prompts stops the action immediately", async () => {
  const targets = [
    ["SettingsPanel.tsx", "handleDeletePasskey", ["passkey"], {}, /Remove this passkey/],
    ["SettingsPanel.tsx", "handleDisable2FA", [], { loading: false }, /Disable two-factor authentication/],
    ["SettingsPanel.tsx", "handleUnlinkDiscord", [], { discordUnlinkLoading: false }, /Unlink Discord/],
    ["admin/AdminMembers.tsx", "updateRole", ["member", "officer"], { members: [{ id: "member", name: "Casey" }] }, /Casey.*officer/],
    ["StudioManager.tsx", "handleCancelRequest", ["booking"], {}, /Cancel this studio request/],
    ["DarkroomScheduleCalendar.tsx", "handleRegistration", [{ id: "slot" }, "DELETE"], {}, /Leave this darkroom session/],
    ["admin/AdminDarkroomSchedule.tsx", "handleEndSession", ["slot"], {}, /End this darkroom session/],
    ["EquipmentDashboard.tsx", "handleLoanAction", ["loan", "confirm_return"], { LOAN_ACTION_CONFIRMATIONS }, /equipment has been returned/],
    [competitionFile, "archiveDiscordForum", [{ id: "photo-challenge", title: "Winter Light" }], { archivingCompetitionId: null }, /Archive.*Winter Light/],
    ["admin/admin-events/useEventPhotos.ts", "deletePhoto", ["photo"], { eventId: "event", busyPhotoId: null }, /Delete this event photo/],
  ];

  for (const [file, name, args, globals, expected] of targets) {
    const prompts = [];
    const handler = await getHandler(file, name, {
      ...globals,
      window: { confirm(message) { prompts.push(message); return false; } },
    });
    await handler(...args);
    assert.match(prompts[0] ?? "", expected, `${file} confirms ${name}`);
  }
});

test("activation keys and the darkroom banner omit the removed copy", async () => {
  const read = (file) => readFile(new URL(`../src/components/dashboard/${file}`, import.meta.url), "utf8");
  assert.doesNotMatch(await read("admin/AdminKeys.tsx"), /Times use Indianapolis time\./);
  assert.doesNotMatch(await read("DarkroomManager.tsx"), /Ready to log your next development\./);
});
