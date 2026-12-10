import DashboardPagination from "@/components/dashboard/DashboardPagination";
import type { GalleryPageMeta } from "@/lib/gallery-images";

interface AdminGalleryPaginationProps {
  meta: GalleryPageMeta;
  onPageChange: (page: number) => void;
}

export default function AdminGalleryPagination({ meta, onPageChange }: AdminGalleryPaginationProps) {
  return <DashboardPagination ariaLabel="Admin gallery pagination" page={meta.page} pageSize={meta.perPage} totalItems={meta.total} totalPages={meta.totalPages} onPageChange={onPageChange} />;
}
