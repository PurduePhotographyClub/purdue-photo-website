import type { KeyboardEvent } from "react";

export const ADMIN_STUDIO_TABS = [
  { id: "pending", label: "Pending Requests", emptyLabel: "No pending studio requests." },
  { id: "approved", label: "Approved Upcoming", emptyLabel: "No upcoming approved studio reservations." },
  { id: "resolved", label: "Resolved", emptyLabel: "No resolved studio requests." },
] as const;

export type AdminStudioTab = typeof ADMIN_STUDIO_TABS[number]["id"];

interface AdminStudioTabsProps {
  activeTab: AdminStudioTab;
  counts: Record<AdminStudioTab, number>;
  onTabChange: (tab: AdminStudioTab) => void;
}

export default function AdminStudioTabs({ activeTab, counts, onTabChange }: AdminStudioTabsProps) {
  const moveTabFocus = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % ADMIN_STUDIO_TABS.length;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + ADMIN_STUDIO_TABS.length) % ADMIN_STUDIO_TABS.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = ADMIN_STUDIO_TABS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = ADMIN_STUDIO_TABS[nextIndex];
    onTabChange(nextTab.id);
    document.getElementById(`admin-studio-tab-${nextTab.id}`)?.focus();
  };

  return (
    <div role="tablist" aria-label="Studio requests" data-dashboard-tabs className="flex overflow-x-auto border-b border-neutral-800 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {ADMIN_STUDIO_TABS.map((tab, index) => (
        <button
          type="button"
          key={tab.id}
          id={`admin-studio-tab-${tab.id}`}
          role="tab"
          aria-controls="admin-studio-active-panel"
          aria-selected={activeTab === tab.id}
          tabIndex={activeTab === tab.id ? 0 : -1}
          onClick={() => onTabChange(tab.id)}
          onKeyDown={event => moveTabFocus(event, index)}
          className={`-mb-px min-h-11 shrink-0 border-b-2 px-5 py-3 text-[10px] uppercase tracking-[0.2em] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-400 ${
            activeTab === tab.id
              ? "border-white text-white"
              : "border-transparent text-neutral-500 hover:text-neutral-300"
          }`}
        >
          {`${tab.label} (${counts[tab.id]})`}
        </button>
      ))}
    </div>
  );
}
