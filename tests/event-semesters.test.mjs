import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { getEventSemester, getEventSemesters } from "../src/lib/event-semesters.ts";

test("event semesters use January through June for Spring and July through December for Fall", () => {
  for (const month of ["01", "02", "03", "04", "05", "06"]) {
    assert.equal(getEventSemester(`2027-${month}-15`).label, "Spring 2027");
  }
  for (const month of ["07", "08", "09", "10", "11", "12"]) {
    assert.equal(getEventSemester(`2026-${month}-15`).label, "Fall 2026");
  }
});

test("semester boundaries follow Purdue time while date-only events retain their calendar day", () => {
  assert.equal(getEventSemester("2027-01-01T04:59:59Z").label, "Fall 2026");
  assert.equal(getEventSemester("2027-01-01T05:00:00Z").label, "Spring 2027");
  assert.equal(getEventSemester("2027-07-01T03:59:59Z").label, "Spring 2027");
  assert.equal(getEventSemester("2027-07-01T04:00:00Z").label, "Fall 2027");
  assert.equal(getEventSemester("2027-01-01").label, "Spring 2027");
  assert.equal(getEventSemester("2027-07-01").label, "Fall 2027");
});

test("semester options are unique, newest first, and exclude invalid dates without changing events", () => {
  const events = Object.freeze([
    Object.freeze({ date: "2026-10-01" }),
    Object.freeze({ date: "2027-03-01" }),
    Object.freeze({ date: "2027-11-01" }),
    Object.freeze({ date: "2027-05-01" }),
    Object.freeze({ date: "not-a-date" }),
  ]);
  assert.deepEqual(getEventSemesters(events).map(({ label }) => label), ["Fall 2027", "Spring 2027", "Fall 2026"]);
  assert.deepEqual(events.map(({ date }) => date), ["2026-10-01", "2027-03-01", "2027-11-01", "2027-05-01", "not-a-date"]);
  assert.deepEqual(getEventSemesters([]), []);
  for (const date of ["", "invalid", "2027-02-30", "2027-13-01", "2027-01-00"]) {
    assert.equal(getEventSemester(date), null);
  }
});
