/**
 * Presentation groups for the staff and client sidebars.
 * Access filtering stays in `getSidebarRoutes`; this only buckets routes that already passed.
 */

export const NAV_SECTION_ORDER = [
  "overview",
  "people",
  "operations",
  "sales",
  "finance",
  "insights",
  "commerce",
  "account",
] as const;

export type NavSectionId = (typeof NAV_SECTION_ORDER)[number];

const SECTION_PATHS: Record<NavSectionId, readonly string[]> = {
  overview: ["/dashboard"],
  people: [
    "/staff",
    "/wellbeing",
    "/leave",
    "/warnings",
    "/payslips",
    "/documents",
    "/knowledge",
    "/feedback",
  ],
  operations: [
    "/visits",
    "/merchandise",
    "/calls",
    "/deliveries",
    "/store-operations",
    "/assets",
    "/planning",
    "/geofences",
    "/iot",
    "/iot/cameras",
  ],
  sales: [
    "/leads",
    "/pipeline",
    "/clients",
    "/takeoff",
    "/products",
    "/resellers",
    "/competitors",
    "/visualiser",
    "/sales-tips",
    "/news",
    "/rewards",
    "/loyalty",
  ],
  finance: ["/claims", "/approvals"],
  insights: ["/reports", "/performance", "/usage"],
  commerce: ["/store", "/orders", "/projects"],
  account: ["/settings", "/banners", "/call-quality", "/account"],
};

export type GroupedNavSection<T> = {
  id: NavSectionId;
  routes: T[];
};

/**
 * Bucket already-filtered routes into labeled sections, skipping empty ones.
 * Order inside a section follows `SECTION_PATHS`, not the source array.
 * Paths with no section land at the end of Overview.
 */
export function groupNavRoutes<T extends { path: string }>(
  routes: readonly T[],
): GroupedNavSection<T>[] {
  const byPath = new Map(routes.map((route) => [route.path, route]));
  const used = new Set<string>();

  const sections: GroupedNavSection<T>[] = NAV_SECTION_ORDER.flatMap((id) => {
    const sectionRoutes = SECTION_PATHS[id].flatMap((path) => {
      const route = byPath.get(path);
      if (!route) return [];
      used.add(path);
      return [route];
    });
    if (sectionRoutes.length === 0) return [];
    return [{ id, routes: sectionRoutes }];
  });

  const leftovers = routes.filter((route) => !used.has(route.path));
  if (leftovers.length === 0) return sections;

  const overview = sections.find((section) => section.id === "overview");
  if (overview) {
    overview.routes.push(...leftovers);
    return sections;
  }

  return [{ id: "overview", routes: [...leftovers] }, ...sections];
}
