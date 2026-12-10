export const DASHBOARD_THEME_STORAGE_KEY = "ppc-dashboard-theme";
export type DashboardTheme = "light" | "dark";

export function resolveDashboardTheme(value: unknown): DashboardTheme {
  return value === "dark" ? "dark" : "light";
}

export function initializeDashboardTheme(doc: Document = document, view: Pick<Window, "localStorage" | "addEventListener"> = window) {
  const controls = [...doc.querySelectorAll<HTMLButtonElement>("[data-dashboard-theme-toggle]")];
  const applyTheme = (theme: DashboardTheme) => {
    doc.documentElement.dataset.dashboardTheme = theme;
    doc.documentElement.classList.toggle("dark", theme === "dark");
    const label = theme === "light" ? "Switch to dark theme" : "Switch to light theme";
    for (const control of controls) {
      control.setAttribute("aria-label", label);
      control.setAttribute("title", label);
    }
  };

  applyTheme(resolveDashboardTheme(doc.documentElement.dataset.dashboardTheme));
  for (const control of controls) {
    control.addEventListener("click", () => {
      const nextTheme = doc.documentElement.dataset.dashboardTheme === "light" ? "dark" : "light";
      applyTheme(nextTheme);
      try {
        view.localStorage.setItem(DASHBOARD_THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Theme switching still works when browser storage is unavailable.
      }
    });
  }
  view.addEventListener("storage", event => {
    if (event.key === DASHBOARD_THEME_STORAGE_KEY || event.key === null) {
      applyTheme(resolveDashboardTheme(event.newValue));
    }
  });
}
