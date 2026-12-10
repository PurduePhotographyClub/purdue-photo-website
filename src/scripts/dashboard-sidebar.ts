export function initializeDashboardSidebar(doc: Document = document, view: Pick<Window, "matchMedia" | "localStorage"> = window) {
  const toggle = doc.getElementById("sidebar-toggle");
  const mobileToggle = doc.getElementById("mobile-menu-open");
  const close = doc.getElementById("mobile-menu-close");
  const sidebar = doc.getElementById("sidebar");
  const scrim = doc.getElementById("mobile-scrim");
  const main = doc.getElementById("dashboard-main");
  if (!toggle || !mobileToggle || !close || !sidebar || !scrim || !main) return;

  const desktop = view.matchMedia("(min-width: 768px)");
  let desktopCollapsed = doc.documentElement.dataset.dashboardSidebarCollapsed === "true";
  let mobileOpen = false;

  const renderSidebar = () => {
    const expanded = desktop.matches ? !desktopCollapsed : mobileOpen;
    const mobileDialog = !desktop.matches && mobileOpen;
    doc.documentElement.dataset.dashboardSidebarCollapsed = String(desktopCollapsed);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "Hide sidebar" : "Show sidebar");
    toggle.setAttribute("title", expanded ? "Hide sidebar" : "Show sidebar");
    mobileToggle.setAttribute("aria-expanded", String(expanded));
    mobileToggle.setAttribute("aria-label", expanded ? "Close dashboard menu" : "Open dashboard menu");
    close.setAttribute("aria-expanded", String(expanded));
    sidebar.setAttribute("aria-hidden", String(!expanded));
    sidebar.inert = !expanded;
    sidebar.classList.toggle("-translate-x-full", !expanded);
    main.inert = mobileDialog;
    doc.body.classList.toggle("ppc-nav-open", mobileDialog);
    scrim.classList.toggle("hidden", !mobileDialog);
    scrim.classList.toggle("opacity-0", !mobileDialog);
    if (mobileDialog) {
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
    } else {
      sidebar.removeAttribute("role");
      sidebar.removeAttribute("aria-modal");
    }
  };

  const setExpanded = (expanded: boolean) => {
    if (desktop.matches) {
      desktopCollapsed = !expanded;
      try {
        view.localStorage.setItem("ppc-dashboard-sidebar-collapsed", String(desktopCollapsed));
      } catch {
        // The toggle still works when browser storage is unavailable.
      }
    } else {
      mobileOpen = expanded;
    }
    renderSidebar();
    if (!desktop.matches && expanded) close.focus();
    else if (!expanded) (desktop.matches ? toggle : mobileToggle).focus();
  };

  toggle.addEventListener("click", () => setExpanded(desktop.matches ? desktopCollapsed : !mobileOpen));
  mobileToggle.addEventListener("click", () => setExpanded(!mobileOpen));
  close.addEventListener("click", () => setExpanded(false));
  scrim.addEventListener("click", () => setExpanded(false));
  desktop.addEventListener("change", () => {
    mobileOpen = false;
    renderSidebar();
    const focusInsideHiddenSidebar = sidebar.inert && sidebar.contains(doc.activeElement);
    const focusInsideHiddenControl = desktop.matches
      ? doc.activeElement === mobileToggle || doc.activeElement === close
      : doc.activeElement === toggle;
    if (focusInsideHiddenSidebar || focusInsideHiddenControl) (desktop.matches ? toggle : mobileToggle).focus();
  });
  doc.addEventListener("keydown", event => {
    if (desktop.matches || !mobileOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setExpanded(false);
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...sidebar.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')]
      .filter(control => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  renderSidebar();
}
