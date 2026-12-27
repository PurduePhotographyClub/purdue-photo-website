import { DASHBOARD_PAGE_SIZE, getDashboardPageNumbers } from "@/lib/dashboard-pagination";

interface DashboardPaginationProps {
  ariaLabel: string;
  disabled?: boolean;
  itemSummary?: string;
  onPageChange: (page: number) => void;
  page: number;
  pageSize?: number;
  totalItems: number;
  totalPages: number;
}

const buttonClass = "inline-flex min-h-11 min-w-11 items-center justify-center border border-neutral-800 px-3 text-[10px] uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:border-neutral-600 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-30";

export default function DashboardPagination({
  ariaLabel, disabled = false, itemSummary, onPageChange, page, pageSize = DASHBOARD_PAGE_SIZE, totalItems, totalPages,
}: DashboardPaginationProps) {
  if (totalItems === 0) return null;
  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  return (
    <nav aria-label={ariaLabel} className="flex min-w-0 flex-wrap items-center justify-center gap-2 border-t border-neutral-800 pt-4">
      <p role="status" aria-live="polite" className="w-full text-center text-[10px] leading-5 text-neutral-400">
        <span className="block text-neutral-200">Page {page} of {totalPages}</span>
        {itemSummary ?? `${firstItem}–${lastItem} of ${totalItems}`}
      </p>
      <button type="button" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)} className={buttonClass}>Previous</button>
      <div className="hidden flex-wrap justify-center gap-2 sm:flex">
        {getDashboardPageNumbers(page, totalPages).map(pageNumber => (
          <button
            type="button"
            key={pageNumber}
            disabled={disabled}
            aria-label={`Go to page ${pageNumber}`}
            aria-current={pageNumber === page ? "page" : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`${buttonClass} ${pageNumber === page ? "border-white bg-white/[0.04] text-white" : ""}`}
          >
            {pageNumber}
          </button>
        ))}
      </div>
      <button type="button" disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)} className={buttonClass}>Next</button>
    </nav>
  );
}
