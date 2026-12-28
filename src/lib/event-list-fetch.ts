import { fetchPublicJson } from "./http.ts";

const EVENT_BATCH_SIZE = 100;
const MAX_EVENT_OFFSET = 10_000;
type EventRow = Record<string, unknown>;

export async function fetchAllEventRows(
  url: string,
  fetchPage: (url: string) => Promise<EventRow[]> = fetchPublicJson<EventRow[]>,
): Promise<EventRow[]> {
  let events: EventRow[] = [];
  for (let offset = 0; offset <= MAX_EVENT_OFFSET; offset += EVENT_BATCH_SIZE) {
    const rows = await fetchPage(offset === 0 ? url : `${url}&offset=${offset}`);
    if (!Array.isArray(rows)) throw new Error("Could not load the event archive.");
    events = [...events, ...rows];
    if (rows.length < EVENT_BATCH_SIZE) return events;
  }
  throw new Error("The event archive exceeds the available pagination range.");
}
