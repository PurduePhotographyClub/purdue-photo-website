import { getClubDateParts } from "./club-time.ts";
import type { WebsiteEvent } from "./events.ts";

interface EventSemester {
  id: string;
  label: string;
  order: number;
}

export function getEventSemester(value: string): EventSemester | null {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return null;
  if (dateOnly && date.toISOString().slice(0, 10) !== value) return null;

  const { year, month } = dateOnly
    ? { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }
    : getClubDateParts(date);
  const half = month <= 6 ? 1 : 2;
  return {
    id: `${year}-${half}`,
    label: `${half === 1 ? "Spring" : "Fall"} ${year}`,
    order: year * 2 + half,
  };
}

export function getEventSemesters(events: readonly Pick<WebsiteEvent, "date">[]) {
  const semesters = events
    .map((event) => getEventSemester(event.date))
    .filter((semester): semester is EventSemester => semester !== null);
  return [...new Map(semesters.map((semester) => [semester.id, semester])).values()]
    .toSorted((first, second) => second.order - first.order);
}
