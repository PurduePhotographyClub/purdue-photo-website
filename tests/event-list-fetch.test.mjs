import "./helpers/register-typescript-jsx-paths.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { fetchAllEventRows } from "../src/lib/event-list-fetch.ts";

const key = "/api/events?limit=100&include=photo-summary";
const rows = (count) => Array.from({ length: count }, (_, id) => ({ id: String(id) }));

test("the public archive loads every API batch so earlier semesters remain reachable", async () => {
  const source = rows(215);
  const calls = [];
  const result = await fetchAllEventRows(key, async (url) => {
    calls.push(url);
    const offset = Number(new URL(url, "https://example.test").searchParams.get("offset") ?? 0);
    return source.slice(offset, offset + 100);
  });
  assert.deepEqual(result, source);
  assert.deepEqual(calls, [key, `${key}&offset=100`, `${key}&offset=200`]);
});

test("empty, short, and exact API batches stop at the end of the archive", async () => {
  for (const count of [0, 20, 100]) {
    const source = rows(count);
    let calls = 0;
    const result = await fetchAllEventRows(key, async () => calls++ === 0 ? source : []);
    assert.deepEqual(result, source);
    assert.equal(calls, count === 100 ? 2 : 1);
  }
});

test("failed or malformed later batches cannot replace the archive with partial results", async () => {
  await assert.rejects(fetchAllEventRows(key, async (url) => {
    if (url === key) return rows(100);
    throw new Error("Worker unavailable");
  }), /Worker unavailable/);
  await assert.rejects(fetchAllEventRows(key, async () => ({ error: "Invalid response" })), /event/i);
});

test("archive loading stops at the API offset boundary instead of repeating a capped page", async () => {
  let calls = 0;
  await assert.rejects(fetchAllEventRows(key, async () => {
    calls += 1;
    return rows(100);
  }), /archive/i);
  assert.equal(calls, 101);
});
