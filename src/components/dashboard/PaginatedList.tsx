import { useState, type ReactNode } from "react";
import { getDashboardPage } from "@/lib/dashboard-pagination";
import DashboardPagination from "./DashboardPagination";

interface PaginatedListProps<T> {
  children: (items: T[]) => ReactNode;
  items: readonly T[];
  label: string;
  resetKey?: string;
}

export default function PaginatedList<T>(props: PaginatedListProps<T>) {
  return <ListPage key={props.resetKey ?? ""} {...props} />;
}

function ListPage<T>({ children, items, label }: PaginatedListProps<T>) {
  const [page, setPage] = useState(1);
  const pagination = getDashboardPage(items, page);

  return (
    <div className="min-w-0 space-y-4">
      {children(pagination.items)}
      <DashboardPagination
        ariaLabel={`${label} pagination`}
        {...pagination}
        onPageChange={setPage}
      />
    </div>
  );
}
