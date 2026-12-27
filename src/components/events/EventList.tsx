import { useRef, useState, type ReactNode } from "react";
import DashboardPagination from "@/components/dashboard/DashboardPagination";
import { getDashboardPage } from "@/lib/dashboard-pagination";
import { getEventSemester, getEventSemesters } from "@/lib/event-semesters";
import type { WebsiteEvent } from "@/lib/events";

interface EventListProps {
  children: (events: WebsiteEvent[], startIndex: number) => ReactNode;
  events: readonly WebsiteEvent[];
  title: string;
}

export default function EventList({ children, events, title }: EventListProps) {
  const [selection, setSelection] = useState({ semester: "all", page: 1 });
  const listRef = useRef<HTMLDivElement>(null);
  const semesters = getEventSemesters(events);
  const semester = semesters.some(({ id }) => id === selection.semester) ? selection.semester : "all";
  const filteredEvents = semester === "all" ? events : events.filter((event) => getEventSemester(event.date)?.id === semester);
  const pagination = getDashboardPage(filteredEvents, semester === selection.semester ? selection.page : 1);
  const startIndex = (pagination.page - 1) * pagination.pageSize;

  function changePage(page: number) {
    setSelection({ semester, page });
    listRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={listRef} className="min-w-0 scroll-mt-28">
      <EventListHeader title={title} count={pagination.totalItems}>
        <label className="relative z-[31] flex min-w-0 items-center gap-3 text-[10px] uppercase tracking-[0.15em] text-neutral-500">
          Semester
          <select
            aria-label={`${title} semester`}
            value={semester}
            onChange={(event) => setSelection({ semester: event.target.value, page: 1 })}
            className="min-h-11 min-w-0 border border-neutral-800 bg-neutral-950 px-3 text-xs tracking-normal text-neutral-300 transition-colors hover:border-neutral-600 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <option value="all">All semesters</option>
            {semesters.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>
      </EventListHeader>
      {children(pagination.items, startIndex)}
      <div className="relative z-[31] mt-6 bg-neutral-950">
        <DashboardPagination ariaLabel={`${title} pagination`} {...pagination} onPageChange={changePage} />
      </div>
    </div>
  );
}

export function EventListHeader({ children, count, title }: { children?: ReactNode; count: number; title: string }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <h2 className="text-3xl tracking-wider text-neutral-100 md:text-4xl" style={{ fontFamily: "'Playfair Display', serif" }}>{title}</h2>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {children}
      </div>
    </div>
  );
}
