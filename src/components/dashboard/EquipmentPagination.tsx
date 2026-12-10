import DashboardPagination from "./DashboardPagination";

interface EquipmentPaginationProps {
  ariaLabel: string;
  onPageChange: (page: number) => void;
  page: number;
  totalItems: number;
  totalPages: number;
}

export default function EquipmentPagination(props: EquipmentPaginationProps) {
  return <DashboardPagination {...props} />;
}
