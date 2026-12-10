export const DASHBOARD_PAGE_SIZE = 10;

export interface DashboardPageMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export function getDashboardPage<T>(items: readonly T[], requestedPage: number) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / DASHBOARD_PAGE_SIZE));
  const normalizedPage = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  const page = Math.min(Math.max(1, normalizedPage), totalPages);
  const start = (page - 1) * DASHBOARD_PAGE_SIZE;
  return {
    items: items.slice(start, start + DASHBOARD_PAGE_SIZE),
    page,
    pageSize: DASHBOARD_PAGE_SIZE,
    totalItems,
    totalPages,
  };
}

export function getDashboardPageNumbers(page: number, totalPages: number) {
  return [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter(value => value >= 1 && value <= totalPages)
    .toSorted((first, second) => first - second);
}
