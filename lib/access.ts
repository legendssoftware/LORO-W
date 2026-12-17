/**
 * Role-based access: allowed routes and route guards for loro-web.
 * Standard users get operational paths + role-scoped reports; no competitors / competitor overview.
 */

/** Paths any signed-in user with "standard" role can access (view-only scope) */
export const STANDARD_USER_PATHS = [
    "/dashboard",
    "/visits",
    "/leads",
    "/card-builder",
    "/pipeline",
    "/clients",
    "/planning",
    "/claims",
    "/takeoff",
    "/deliveries",
    "/assets",
    "/payslips",
    "/knowledge",
    "/reports",
    "/settings",
] as const;

/** Reports data visibility: org = everyone, team = self+managedStaff, self = authenticated user only. */
export type ReportsDataScope = "org" | "team" | "self";

/** Admin and owner always see the full organisation, even with a team assigned. */
const REPORTS_UNRESTRICTED_ORG_LEVELS = new Set<string>(["admin", "owner"]);

/**
 * Organisation-wide only when they do not manage a team.
 * Manager and supervisor are excluded: they see self + their team.
 */
const REPORTS_ORG_LEVELS = new Set<string>([
    "admin",
    "owner",
    "developer",
    "support",
    "hr",
    "executive",
]);

/**
 * True when the user may open `/reports`.
 * All staff (non-client) — Overview + Targets scoped by getReportsDataScope.
 */
export function canAccessReports(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    if (level === "client") return false;
    return true;
}

/** Profile fields used by Performance Tracker (mirrors server canAccessPerformanceTrackerApi). */
export type PerformanceAccessUser = {
    accessLevel?: string | null;
    role?: string | null;
    workforceType?: string | null;
    managedBranches?: number[] | null;
    managedStaff?: number[] | null;
    /** Explicit grant. Role, workforce, and managed branches do not grant access. */
    canAccessPerformanceTracking?: boolean | null;
};

/**
 * Sales Performance Tracker (`/performance`) — same rule as APK and GET /reports/performance/*.
 * Allowed only when the user has been granted performance tracking.
 */
export function canAccessPerformanceTracker(
    user: PerformanceAccessUser | null | undefined
): boolean {
    return user?.canAccessPerformanceTracking === true;
}

const WELLBEING_DASHBOARD_LEVELS = new Set([
    "manager",
    "supervisor",
    "executive",
    "hr",
    "owner",
    "admin",
]);

/** Daily Employee Pulse dashboard for managers, HR, executives, owners, and admins. */
export function canAccessWellbeingDashboard(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level || level === "client") return false;
    return WELLBEING_DASHBOARD_LEVELS.has(level);
}

/**
 * Three-tier reports data scope (mirrors server resolveReportsScopeForUser).
 * - org: admin/owner always; developer, support, hr, executive only when they have no team
 * - team: anyone except admin/owner who has managedStaff and/or managedBranches (self + their team)
 * - self: manager, supervisor, and everyone else with no team
 */
export function getReportsDataScope(
    accessLevel: string | undefined,
    assignments?: ReportsTeamAssignments | null
): ReportsDataScope {
    const level = normalize(accessLevel);
    if (!level) return "self";
    if (REPORTS_UNRESTRICTED_ORG_LEVELS.has(level)) return "org";
    if (hasReportsTeamAssignments(assignments)) return "team";
    if (REPORTS_ORG_LEVELS.has(level)) return "org";
    return "self";
}

/** Team assignments on the signed-in profile that upgrade `self` reports scope to `team`. */
export type ReportsTeamAssignments = {
    managedStaff?: number[] | null;
    managedBranches?: number[] | null;
};

/** True when the profile has at least one managed staff member or managed branch. */
export function hasReportsTeamAssignments(
    assignments?: ReportsTeamAssignments | null
): boolean {
    if (!assignments) return false;
    return (
        (Array.isArray(assignments.managedStaff) && assignments.managedStaff.length > 0) ||
        (Array.isArray(assignments.managedBranches) && assignments.managedBranches.length > 0)
    );
}

/**
 * True when the user can see multi-user Targets / Overview filters (org or team).
 */
export function canViewMultiUserReports(
    accessLevel: string | undefined,
    assignments?: ReportsTeamAssignments | null
): boolean {
    return getReportsDataScope(accessLevel, assignments) !== "self";
}

/**
 * @deprecated Prefer getReportsDataScope / canViewMultiUserReports.
 * True for org or team scope (not pure self).
 */
export function isReportsElevatedViewer(
    accessLevel: string | undefined
): boolean {
    return canViewMultiUserReports(accessLevel);
}

/**
 * Competitors list and the full Competitor Overview toolkit (tracking, summary, simulation, geocode).
 * Restricted (standard) users are denied the competitors list; they may open a limited map from Planning.
 */
export function canAccessCompetitors(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level || level === "client") return false;
    return !RESTRICTED_ACCESS_LEVELS.has(level);
}

/**
 * Competitor Overview map (`/visualiser`).
 * Standard users may open it from Planning; operational tools stay gated by canAccessCompetitors.
 */
export function canAccessVisualiser(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level || level === "client") return false;
    return true;
}

export type StandardUserPath = (typeof STANDARD_USER_PATHS)[number];

/** Paths that do not require role checks (public or auth-only) */
export const PUBLIC_OR_AUTH_PATHS = [
    "/",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/onboarding",
    "/employee-intake",
    "/delivery",
    "/c",
] as const;

/** Client portal routes (linked-client users with accessLevel client). */
export const CLIENT_PORTAL_PATHS = [
    "/dashboard",
    "/store",
    "/orders",
    "/projects",
    "/account",
] as const;

export type ClientPortalPath = (typeof CLIENT_PORTAL_PATHS)[number];

/** Sidebar nav for client portal users. */
export const CLIENT_SIDEBAR_ROUTES: { path: string; label: string }[] = [
    { path: "/dashboard", label: "Home" },
    { path: "/store", label: "Store" },
    { path: "/orders", label: "Orders" },
    { path: "/projects", label: "Projects" },
    { path: "/account", label: "Account" },
];

/**
 * Access levels that are restricted to STANDARD_USER_PATHS only.
 * All other roles (e.g. owner, admin, manager) can access any route.
 */
const RESTRICTED_ACCESS_LEVELS = new Set<string>([
    "user",
    "member",
    "technician",
    "support",
    "developer",
    "analyst",
    "accountant",
    "auditor",
    "consultant",
    "coordinator",
    "specialist",
    "trainer",
    "researcher",
    "officer",
    "cashier",
    "receptionist",
    "secretary",
    "security",
    "cleaner",
    "maintenance",
    "event planner",
    "marketing",
    "hr",
    "finance",
    "accounting",
    "legal",
    "operations",
    "it",
    "development",
    "design",
]);

/** Normalize access level for comparison (lowercase) */
function normalize(accessLevel: string | undefined): string {
    if (accessLevel == null || accessLevel === "") return "";
    return accessLevel.toLowerCase().trim();
}

const ORG_SETTINGS_ACCESS_LEVELS = new Set<string>([
    "admin",
    "owner",
    "manager",
]);

/** True when access level is exactly Admin (dashboard CRM targets column hide). */
export function isAdminAccessLevel(accessLevel: string | undefined): boolean {
    return normalize(accessLevel) === 'admin';
}

/**
 * Call recordings (`/calls`) — audio, transcripts, and signed playback.
 * Admin only; owners, managers, and standard users cannot open the page.
 */
export function canAccessCallRecordings(accessLevel: string | undefined): boolean {
    return isAdminAccessLevel(accessLevel);
}

/**
 * Whether the user may open organisation / branch admin settings (web UI).
 */
export function canAccessOrgSettings(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return ORG_SETTINGS_ACCESS_LEVELS.has(level);
}

/** Roles that can view and edit organisation app banners (matches server OrganisationBannersController). */
const BANNER_MANAGE_ACCESS_LEVELS = new Set<string>([
    "admin",
    "owner",
    "manager",
    "design",
]);

/**
 * Whether the user may open /banners and create / edit / delete organisation banners.
 * Org-settings roles plus the design team.
 */
export function canManageBanners(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return BANNER_MANAGE_ACCESS_LEVELS.has(level);
}

/**
 * Whether the user may open /settings (calendar tab for all staff; org tabs for admins).
 */
export function canAccessUserSettings(accessLevel: string | undefined): boolean {
    if (isClientPortalUser(accessLevel)) return false;
    const level = normalize(accessLevel);
    return Boolean(level);
}

const COMPETITOR_MANAGE_LEVELS = new Set<string>(["admin", "manager"]);

/**
 * True when the user can POST/PATCH competitors per server CompetitorsController roles.
 */
export function canManageCompetitors(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return COMPETITOR_MANAGE_LEVELS.has(level);
}

/**
 * True when the user can DELETE (soft) competitors (admin-only on server).
 */
export function canDeleteCompetitors(accessLevel: string | undefined): boolean {
    return normalize(accessLevel) === "admin";
}

const ORG_ASSET_MANAGER_LEVELS = new Set<string>(["admin", "owner", "manager"]);

/** Create, reassign, delete, and organisation-wide asset inventory. */
export function canManageOrgAssets(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return ORG_ASSET_MANAGER_LEVELS.has(level);
}

const CLAIMS_MANAGE_LEVELS = new Set<string>(["admin", "manager"]);

/** Approve / decline / mark paid on claims (aligned with mobile manager actions). */
export function canManageClaims(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return CLAIMS_MANAGE_LEVELS.has(level);
}

/** Roles allowed on JournalController (create, list, update). */
const MERCHANDISE_ACCESS_LEVELS = new Set<string>([
    "admin",
    "owner",
    "manager",
    "support",
    "user",
    "member",
    "technician",
]);

/**
 * Merchandise (`/merchandise`) — journal logs from the mobile app.
 * Matches JournalController @Roles. Clients and other roles are denied.
 */
export function canAccessMerchandise(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return MERCHANDISE_ACCESS_LEVELS.has(level);
}

const MERCHANDISE_MANAGE_LEVELS = new Set<string>(["admin", "manager"]);

/** Publish, reject, and delete merchandise logs (mobile manage bar). */
export function canManageMerchandise(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return MERCHANDISE_MANAGE_LEVELS.has(level);
}

/**
 * Org-wide GET /journal. Matches the mobile admin list.
 * Other roles use GET /journal/for/:uid.
 */
export function canViewOrgMerchandiseList(accessLevel: string | undefined): boolean {
    return normalize(accessLevel) === "admin";
}

function hasAccessLevel(accessLevel: string | undefined, levels: Set<string>): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return levels.has(level);
}

/** LeaveController staff set: list, create, and cancel. */
const LEAVE_ACCESS_LEVELS = new Set<string>([
    "admin",
    "manager",
    "support",
    "developer",
    "user",
    "member",
    "owner",
    "technician",
]);

const LEAVE_DECIDE_LEVELS = new Set<string>(["admin", "manager", "owner"]);

/** WarningsController list/manage roles (delete stays admin/owner). */
const WARNINGS_ACCESS_LEVELS = new Set<string>([
    "admin",
    "manager",
    "support",
    "developer",
    "owner",
    "hr",
]);

const ATTENDANCE_REPORT_SEND_LEVELS = new Set<string>(["admin", "owner", "hr"]);

/** DocsController read roles, including a person's own documents. */
const DOCUMENTS_ACCESS_LEVELS = new Set<string>([
    "admin",
    "manager",
    "support",
    "developer",
    "user",
    "member",
    "owner",
    "technician",
]);

const FEEDBACK_ACCESS_LEVELS = new Set<string>(["admin", "manager", "owner"]);

const GEOFENCE_VIEW_LEVELS = new Set<string>([
    "admin",
    "manager",
    "support",
    "developer",
    "user",
    "member",
    "owner",
    "technician",
]);

const GEOFENCE_EDIT_LEVELS = new Set<string>(["admin", "manager"]);

const USAGE_ACCESS_LEVELS = new Set<string>(["admin", "owner", "manager"]);

const CATALOGUE_ADMIN_LEVELS = new Set<string>(["admin", "manager", "owner"]);

/** NewsController and RewardsController staff set. */
const STAFF_MODULE_LEVELS = new Set<string>([
    "admin",
    "manager",
    "support",
    "developer",
    "user",
    "member",
    "owner",
    "technician",
]);

const ERP_ADMIN_LEVELS = new Set<string>(["admin", "owner", "developer"]);

const ERP_HEALTH_READ_LEVELS = new Set<string>(["admin", "owner", "manager", "developer"]);

const WEBHOOK_ACCESS_LEVELS = new Set<string>([
    "admin",
    "owner",
    "manager",
    "hr",
    "developer",
]);

const PAYSLIP_IMPORT_LEVELS = new Set<string>(["admin", "owner", "developer"]);

const QUOTATION_CONVERT_LEVELS = new Set<string>(["admin", "manager"]);

/** True when the user may open `/leave`. Own-row filtering stays in the page. */
export function canAccessLeave(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, LEAVE_ACCESS_LEVELS);
}

/** Approve, reject, or delete a leave request. */
export function canDecideLeave(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, LEAVE_DECIDE_LEVELS);
}

/** True when the user only manages their own leave rows. */
export function canOnlySeeOwnLeave(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    return level === "user" || level === "member";
}

export function canAccessWarnings(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, WARNINGS_ACCESS_LEVELS);
}

export function canDeleteWarnings(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    return level === "admin" || level === "owner";
}

/** Morning, evening, and absence report send buttons. */
export function canSendAttendanceReports(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, ATTENDANCE_REPORT_SEND_LEVELS);
}

export function canAccessDocuments(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, DOCUMENTS_ACCESS_LEVELS);
}

/** Knowledge Centre (policies, procedures, datasheets) is readable by every staff role. */
export function canAccessKnowledge(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    return level !== "" && !isClientPortalUser(accessLevel);
}

/** Org document library management. Other readers see their own files. */
export function canManageDocuments(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, CATALOGUE_ADMIN_LEVELS);
}

export function canAccessFeedback(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, FEEDBACK_ACCESS_LEVELS);
}

export function canAccessGeofences(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, GEOFENCE_VIEW_LEVELS);
}

export function canEditGeofences(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, GEOFENCE_EDIT_LEVELS);
}

export function canAccessUsage(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, USAGE_ACCESS_LEVELS);
}

export function canAccessProductsAdmin(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, CATALOGUE_ADMIN_LEVELS);
}

export function canAccessNews(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, STAFF_MODULE_LEVELS);
}

/** Admin editor. Tip of the day on Home is separate and open to staff. */
export function canManageSalesTips(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, CATALOGUE_ADMIN_LEVELS);
}

export function canAccessResellers(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, CATALOGUE_ADMIN_LEVELS);
}

export function canAccessRewards(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, STAFF_MODULE_LEVELS);
}

export function canAccessLoyalty(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, CATALOGUE_ADMIN_LEVELS);
}

export function canRunErpImport(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, ERP_ADMIN_LEVELS);
}

export function canReadErpHealth(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, ERP_HEALTH_READ_LEVELS);
}

export function canManageErpCache(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, ERP_ADMIN_LEVELS);
}

export function canManageWebhooks(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, WEBHOOK_ACCESS_LEVELS);
}

export function canImportPayslips(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, PAYSLIP_IMPORT_LEVELS);
}

export function canConvertQuotations(accessLevel: string | undefined): boolean {
    return hasAccessLevel(accessLevel, QUOTATION_CONVERT_LEVELS);
}

export function canRollbackQuotations(accessLevel: string | undefined): boolean {
    return normalize(accessLevel) === "admin";
}

const APPROVALS_MANAGE_LEVELS = new Set<string>([
    "admin",
    "manager",
    "owner",
    "hr",
    "finance",
    "accounting",
    "accountant",
    "supervisor",
]);

/** View and decide approvals (web inbox + HR portal). Typed users can open even without these roles. */
export function canManageApprovals(
    accessLevel: string | undefined,
    approvableTypes?: string[] | null,
): boolean {
    if (Array.isArray(approvableTypes) && approvableTypes.length > 0) return true;
    const level = normalize(accessLevel);
    if (!level) return false;
    return APPROVALS_MANAGE_LEVELS.has(level);
}

/**
 * Paginated GET /claims. Admin and owner see every claim. A user who manages a team
 * sees that team's claims. Everyone else uses GET /claims/me.
 */
export function canViewOrgClaimsList(
    accessLevel: string | undefined,
    assignments?: ReportsTeamAssignments | null
): boolean {
    const level = normalize(accessLevel);
    if (level === "admin" || level === "owner") return true;
    return getReportsDataScope(accessLevel, assignments) === "team";
}

function isSettingsPath(pathNormalized: string): boolean {
    return (
        pathNormalized === "/settings" ||
        pathNormalized.startsWith("/settings/")
    );
}

function isBannersPagePath(pathNormalized: string): boolean {
    return pathNormalized === "/banners" || pathNormalized.startsWith("/banners/");
}

function isOrgSettingsPagePath(pathNormalized: string): boolean {
    return (
        pathNormalized === "/call-quality" ||
        pathNormalized.startsWith("/call-quality/")
    );
}

/** True when the user is a linked-client portal user (not staff CRM "clients" page). */
export function isClientPortalUser(accessLevel: string | undefined): boolean {
    return normalize(accessLevel) === "client";
}

function isClientPortalPath(pathNormalized: string): boolean {
    return CLIENT_PORTAL_PATHS.some(
        (p) => pathNormalized === p || pathNormalized.startsWith(p + "/")
    );
}

/**
 * Returns whether the given path is allowed for the given access level.
 * - Public/auth paths are always allowed.
 * - `/settings` is allowed for all staff (calendar tab); org tabs gated in the page UI.
 * - `/calls` is admin-only (audio + transcripts).
 * - `/reports` is all staff (Overview + Targets scoped by role).
 * - `/performance` is an explicit per-user grant (`canAccessPerformanceTracking`).
 * - `/competitors` is not available to restricted (standard) users.
 * - `/visualiser` is available to all staff; standard users get a limited map (no tracking, summary, or simulation).
 * - Restricted roles only get STANDARD_USER_PATHS (plus Performance when eligible).
 * - Non-restricted roles (e.g. owner, admin, manager) can access other paths except admin-only ones.
 */
export function canAccess(
    path: string,
    accessLevel: string | undefined,
    approvableTypes?: string[] | null,
    performanceUser?: PerformanceAccessUser | null,
): boolean {
    const pathNormalized = path.replace(/\/$/, "") || "/";
    const level = normalize(accessLevel);

    if (
        PUBLIC_OR_AUTH_PATHS.some(
            (p) => pathNormalized === p || pathNormalized.startsWith(p + "/")
        )
    ) {
        return true;
    }

    if (isSettingsPath(pathNormalized)) {
        return canAccessUserSettings(accessLevel);
    }

    if (isBannersPagePath(pathNormalized)) {
        return canManageBanners(accessLevel);
    }

    if (isOrgSettingsPagePath(pathNormalized)) {
        return canAccessOrgSettings(accessLevel);
    }

    if (
        pathNormalized === "/calls" ||
        pathNormalized.startsWith("/calls/")
    ) {
        return canAccessCallRecordings(accessLevel);
    }

    if (
        pathNormalized === "/reports" ||
        pathNormalized.startsWith("/reports/")
    ) {
        return canAccessReports(accessLevel);
    }

    if (
        pathNormalized === "/wellbeing" ||
        pathNormalized.startsWith("/wellbeing/")
    ) {
        return canAccessWellbeingDashboard(accessLevel);
    }

    if (
        pathNormalized === "/performance" ||
        pathNormalized.startsWith("/performance/")
    ) {
        return canAccessPerformanceTracker({
            accessLevel,
            role: performanceUser?.role,
            workforceType: performanceUser?.workforceType,
            managedBranches: performanceUser?.managedBranches,
            canAccessPerformanceTracking: performanceUser?.canAccessPerformanceTracking,
        });
    }

    if (
        pathNormalized === "/approvals" ||
        pathNormalized.startsWith("/approvals/")
    ) {
        return canManageApprovals(accessLevel, approvableTypes);
    }

    if (
        pathNormalized === "/competitors" ||
        pathNormalized.startsWith("/competitors/")
    ) {
        return canAccessCompetitors(accessLevel);
    }

    if (
        pathNormalized === "/visualiser" ||
        pathNormalized.startsWith("/visualiser/")
    ) {
        return canAccessVisualiser(accessLevel);
    }

    if (
        pathNormalized === "/merchandise" ||
        pathNormalized.startsWith("/merchandise/")
    ) {
        return canAccessMerchandise(accessLevel);
    }

    if (pathNormalized === "/staff" || pathNormalized.startsWith("/staff/")) {
        if (hasReportsTeamAssignments(performanceUser)) return true;
    }

    if (
        pathNormalized === "/store-operations" ||
        pathNormalized.startsWith("/store-operations/")
    ) {
        return canAccessStoreOperations(accessLevel);
    }

    if (pathNormalized === "/leave" || pathNormalized.startsWith("/leave/")) {
        return canAccessLeave(accessLevel);
    }
    if (pathNormalized === "/warnings" || pathNormalized.startsWith("/warnings/")) {
        return canAccessWarnings(accessLevel);
    }
    if (pathNormalized === "/documents" || pathNormalized.startsWith("/documents/")) {
        return canAccessDocuments(accessLevel);
    }
    if (pathNormalized === "/knowledge" || pathNormalized.startsWith("/knowledge/")) {
        return canAccessKnowledge(accessLevel);
    }
    if (pathNormalized === "/feedback" || pathNormalized.startsWith("/feedback/")) {
        return canAccessFeedback(accessLevel);
    }
    if (pathNormalized === "/geofences" || pathNormalized.startsWith("/geofences/")) {
        return canAccessGeofences(accessLevel);
    }
    if (pathNormalized === "/usage" || pathNormalized.startsWith("/usage/")) {
        return canAccessUsage(accessLevel);
    }
    if (pathNormalized === "/products" || pathNormalized.startsWith("/products/")) {
        return canAccessProductsAdmin(accessLevel);
    }
    if (pathNormalized === "/news" || pathNormalized.startsWith("/news/")) {
        return canAccessNews(accessLevel);
    }
    if (pathNormalized === "/sales-tips" || pathNormalized.startsWith("/sales-tips/")) {
        return canManageSalesTips(accessLevel);
    }
    if (pathNormalized === "/resellers" || pathNormalized.startsWith("/resellers/")) {
        return canAccessResellers(accessLevel);
    }
    if (pathNormalized === "/rewards" || pathNormalized.startsWith("/rewards/")) {
        return canAccessRewards(accessLevel);
    }
    if (pathNormalized === "/loyalty" || pathNormalized.startsWith("/loyalty/")) {
        return canAccessLoyalty(accessLevel);
    }

    if (isClientPortalUser(accessLevel)) {
        return isClientPortalPath(pathNormalized);
    }

    if (!level) {
        return false;
    }

    if (RESTRICTED_ACCESS_LEVELS.has(level)) {
        return STANDARD_USER_PATHS.some(
            (p) => pathNormalized === p || pathNormalized.startsWith(p + "/")
        );
    }

    return true;
}

/** Nav item for header */
export interface AllowedRoute {
    path: string;
    label: string;
}

/**
 * Staff sidebar nav items (path + label). Visible only to admin, manager, owner, etc.
 */
export const STAFF_SIDEBAR_ROUTES: { path: string; label: string }[] = [
    { path: "/dashboard", label: "Home" },
    { path: "/staff", label: "Staff" },
    { path: "/wellbeing", label: "Wellbeing" },
    { path: "/iot", label: "IoT" },
    { path: "/iot/cameras", label: "Cameras" },
    { path: "/visits", label: "Visits" },
    { path: "/merchandise", label: "Merchandise" },
    { path: "/calls", label: "Call recordings" },
    { path: "/leads", label: "Leads" },
    { path: "/card-builder", label: "Cards" },
    { path: "/pipeline", label: "Pipeline" },
    { path: "/clients", label: "Clients" },
    { path: "/claims", label: "Claims" },
    { path: "/takeoff", label: "Takeoff" },
    { path: "/deliveries", label: "Deliveries" },
    { path: "/store-operations", label: "Store operations" },
    { path: "/assets", label: "Assets" },
    { path: "/approvals", label: "Approvals" },
    { path: "/payslips", label: "Payslips" },
    { path: "/leave", label: "Leave" },
    { path: "/warnings", label: "Warnings" },
    { path: "/documents", label: "Documents" },
    { path: "/knowledge", label: "Knowledge Centre" },
    { path: "/feedback", label: "Feedback" },
    { path: "/geofences", label: "Geofences" },
    { path: "/usage", label: "Usage" },
    { path: "/products", label: "Products" },
    { path: "/news", label: "News" },
    { path: "/sales-tips", label: "Sales tips" },
    { path: "/resellers", label: "Resellers" },
    { path: "/rewards", label: "Rewards" },
    { path: "/loyalty", label: "Loyalty" },
    { path: "/planning", label: "Planning" },
    { path: "/reports", label: "Reports" },
    { path: "/performance", label: "Performance" },
    { path: "/competitors", label: "Competitors" },
    { path: "/visualiser", label: "Competitor Overview" },
];

/** Sidebar item for user settings (calendar for all staff; org tabs for admin / owner / manager). */
export const STAFF_SETTINGS_ROUTE = { path: "/settings", label: "Settings" } as const;

/** Org-admin Account routes (banners + call quality scorecard). */
export const STAFF_ORG_SETTINGS_ROUTES = [
  { path: "/banners", label: "Banners" },
  { path: "/call-quality", label: "Call quality" },
] as const;

/** Account-section routes for org tooling, filtered per role (banners also open to design). */
export function getOrgAccountRoutes(accessLevel: string | undefined): AllowedRoute[] {
  return STAFF_ORG_SETTINGS_ROUTES.filter((route) =>
    route.path === "/banners"
      ? canManageBanners(accessLevel)
      : canAccessOrgSettings(accessLevel)
  );
}

/**
 * Whether the user may assign, cancel, and otherwise run ePOD dispatch.
 * Admin, manager, and owner qualify. Workforce type management qualifies on its own.
 * HR can open `/deliveries` but must not dispatch.
 */
export function canDispatchDeliveries(
    accessLevelOrUser:
        | string
        | { accessLevel?: string | null; workforceType?: string | null }
        | null
        | undefined,
): boolean {
    if (accessLevelOrUser == null || accessLevelOrUser === '') return false;
    const accessLevel = typeof accessLevelOrUser === 'string' ? accessLevelOrUser : accessLevelOrUser.accessLevel;
    const workforceType = typeof accessLevelOrUser === 'string' ? undefined : accessLevelOrUser.workforceType;
    const level = normalize(accessLevel ?? undefined);
    if (level === 'admin' || level === 'manager' || level === 'owner') return true;
    return normalize(workforceType ?? undefined) === 'management';
}

/**
 * Whether the deliveries list shows every stop in the organisation.
 * Dispatch access levels qualify. Workforce type management qualifies on its own,
 * so a management profile with access level user still sees the office list.
 */
export function canViewOrganisationDeliveries(user: {
    accessLevel?: string;
    workforceType?: string | null;
} | null | undefined): boolean {
    if (!user) return false;
    if (canDispatchDeliveries(user.accessLevel)) return true;
    return normalize(user.workforceType ?? undefined) === 'management';
}

const STORE_OPERATIONS_LEVELS = new Set<string>([
    "admin",
    "owner",
    "manager",
    "supervisor",
    "executive",
    "operations",
    "developer",
]);

/**
 * All-stores operations dashboard. Store managers and the roles above them.
 * @param accessLevel Signed-in access level
 */
export function canAccessStoreOperations(accessLevel: string | undefined): boolean {
    return STORE_OPERATIONS_LEVELS.has(normalize(accessLevel));
}

/** Whether the user may invite or provision staff accounts. */
export function canManageStaffUsers(accessLevel: string | undefined): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    return level === 'admin' || level === 'manager' || level === 'owner' || level === 'hr';
}

/**
 * True for admin, manager, owner and other non-restricted roles; false for user and empty.
 */
export function isStaffDashboardVisible(
    accessLevel: string | undefined
): boolean {
    const level = normalize(accessLevel);
    if (!level) return false;
    if (isClientPortalUser(accessLevel)) return false;
    return !RESTRICTED_ACCESS_LEVELS.has(level);
}

/**
 * Returns nav items for client portal users.
 */
export function getClientSidebarRoutes(): AllowedRoute[] {
    return [...CLIENT_SIDEBAR_ROUTES];
}

/**
 * Returns nav items (path + label) to show for the given access level.
 * Standard users get operational paths + Reports (self-scoped); no Competitors / Competitor Overview.
 * Reports Overview + Targets are available to all staff; data scope is org | team | self.
 */
export function getAllowedRoutes(
    accessLevel: string | undefined,
    approvableTypes?: string[] | null,
    performanceUser?: PerformanceAccessUser | null,
): AllowedRoute[] {
    const level = normalize(accessLevel);

    if (isClientPortalUser(accessLevel)) {
        return getClientSidebarRoutes();
    }

    const fullNav: AllowedRoute[] = [
        { path: "/dashboard", label: "Home" },
        { path: "/visits", label: "Visits" },
        { path: "/leads", label: "Leads" },
        { path: "/card-builder", label: "Cards" },
        { path: "/pipeline", label: "Pipeline" },
        { path: "/clients", label: "Clients" },
        { path: "/claims", label: "Claims" },
        { path: "/takeoff", label: "Takeoff" },
        { path: "/deliveries", label: "Deliveries" },
        ...(canAccessStoreOperations(accessLevel)
            ? [{ path: "/store-operations", label: "Store operations" }]
            : []),
        { path: "/assets", label: "Assets" },
        { path: "/payslips", label: "Payslips" },
        { path: "/planning", label: "Planning" },
        ...(canAccessLeave(accessLevel) ? [{ path: "/leave", label: "Leave" }] : []),
        ...(canAccessWarnings(accessLevel) ? [{ path: "/warnings", label: "Warnings" }] : []),
        ...(canAccessDocuments(accessLevel) ? [{ path: "/documents", label: "Documents" }] : []),
        ...(canAccessKnowledge(accessLevel) ? [{ path: "/knowledge", label: "Knowledge Centre" }] : []),
        ...(canAccessFeedback(accessLevel) ? [{ path: "/feedback", label: "Feedback" }] : []),
        ...(canAccessGeofences(accessLevel) ? [{ path: "/geofences", label: "Geofences" }] : []),
        ...(canAccessUsage(accessLevel) ? [{ path: "/usage", label: "Usage" }] : []),
        ...(canAccessProductsAdmin(accessLevel) ? [{ path: "/products", label: "Products" }] : []),
        ...(canAccessNews(accessLevel) ? [{ path: "/news", label: "News" }] : []),
        ...(canManageSalesTips(accessLevel) ? [{ path: "/sales-tips", label: "Sales tips" }] : []),
        ...(canAccessResellers(accessLevel) ? [{ path: "/resellers", label: "Resellers" }] : []),
        ...(canAccessRewards(accessLevel) ? [{ path: "/rewards", label: "Rewards" }] : []),
        ...(canAccessLoyalty(accessLevel) ? [{ path: "/loyalty", label: "Loyalty" }] : []),
    ];

    if (canAccessMerchandise(accessLevel)) {
        const visitsIndex = fullNav.findIndex((r) => r.path === "/visits");
        fullNav.splice(visitsIndex + 1, 0, { path: "/merchandise", label: "Merchandise" });
    }

    if (canAccessCallRecordings(accessLevel)) {
        const visitsIndex = fullNav.findIndex((r) => r.path === "/visits");
        fullNav.splice(visitsIndex + 1, 0, { path: "/calls", label: "Call recordings" });
    }

    if (canManageApprovals(accessLevel, approvableTypes)) {
        const claimsIndex = fullNav.findIndex((r) => r.path === "/claims");
        fullNav.splice(claimsIndex + 1, 0, { path: "/approvals", label: "Approvals" });
    }

    if (canAccessReports(accessLevel)) {
        fullNav.push({ path: "/reports", label: "Reports" });
    }

    if (
        canAccessPerformanceTracker({
            accessLevel,
            role: performanceUser?.role,
            workforceType: performanceUser?.workforceType,
            managedBranches: performanceUser?.managedBranches,
            canAccessPerformanceTracking: performanceUser?.canAccessPerformanceTracking,
        })
    ) {
        fullNav.push({ path: "/performance", label: "Performance" });
    }

    if (canAccessCompetitors(accessLevel)) {
        fullNav.push(
            { path: "/competitors", label: "Competitors" },
            { path: "/visualiser", label: "Competitor Overview" }
        );
    }

    if (!level) {
        return [];
    }

    if (!RESTRICTED_ACCESS_LEVELS.has(level)) {
        const accountRoutes: AllowedRoute[] = canAccessUserSettings(accessLevel)
            ? [STAFF_SETTINGS_ROUTE]
            : [];
        accountRoutes.push(...getOrgAccountRoutes(accessLevel));
        return [...fullNav, ...accountRoutes];
    }

    const gapRouteAllowed = (path: string): boolean => {
        if (path === "/leave") return canAccessLeave(accessLevel);
        if (path === "/warnings") return canAccessWarnings(accessLevel);
        if (path === "/documents") return canAccessDocuments(accessLevel);
        if (path === "/knowledge") return canAccessKnowledge(accessLevel);
        if (path === "/feedback") return canAccessFeedback(accessLevel);
        if (path === "/geofences") return canAccessGeofences(accessLevel);
        if (path === "/usage") return canAccessUsage(accessLevel);
        if (path === "/products") return canAccessProductsAdmin(accessLevel);
        if (path === "/news") return canAccessNews(accessLevel);
        if (path === "/sales-tips") return canManageSalesTips(accessLevel);
        if (path === "/resellers") return canAccessResellers(accessLevel);
        if (path === "/rewards") return canAccessRewards(accessLevel);
        if (path === "/loyalty") return canAccessLoyalty(accessLevel);
        return false;
    };

    const restrictedNav = fullNav.filter((r) =>
        STANDARD_USER_PATHS.some((p) => p === r.path || r.path.startsWith(p)) ||
        gapRouteAllowed(r.path)
    );

    if (
        canAccessPerformanceTracker({
            accessLevel,
            role: performanceUser?.role,
            workforceType: performanceUser?.workforceType,
            managedBranches: performanceUser?.managedBranches,
            canAccessPerformanceTracking: performanceUser?.canAccessPerformanceTracking,
        }) &&
        !restrictedNav.some((r) => r.path === "/performance")
    ) {
        const reportsIndex = restrictedNav.findIndex((r) => r.path === "/reports");
        restrictedNav.splice(
            reportsIndex >= 0 ? reportsIndex + 1 : restrictedNav.length,
            0,
            { path: "/performance", label: "Performance" }
        );
    }

    if (canAccessStoreOperations(accessLevel) && !restrictedNav.some((r) => r.path === "/store-operations")) {
        const deliveriesIndex = restrictedNav.findIndex((r) => r.path === "/deliveries");
        restrictedNav.splice(
            deliveriesIndex >= 0 ? deliveriesIndex + 1 : restrictedNav.length,
            0,
            { path: "/store-operations", label: "Store operations" }
        );
    }

    if (canAccessMerchandise(accessLevel) && !restrictedNav.some((r) => r.path === "/merchandise")) {
        const visitsIndex = restrictedNav.findIndex((r) => r.path === "/visits");
        restrictedNav.splice(
            visitsIndex >= 0 ? visitsIndex + 1 : restrictedNav.length,
            0,
            { path: "/merchandise", label: "Merchandise" }
        );
    }

    if (canManageApprovals(accessLevel, approvableTypes) && !restrictedNav.some((r) => r.path === "/approvals")) {
        const claimsIndex = restrictedNav.findIndex((r) => r.path === "/claims");
        restrictedNav.splice(
            claimsIndex >= 0 ? claimsIndex + 1 : restrictedNav.length,
            0,
            { path: "/approvals", label: "Approvals" }
        );
    }

    if (
        hasReportsTeamAssignments(performanceUser) &&
        !restrictedNav.some((r) => r.path === "/staff")
    ) {
        restrictedNav.unshift({ path: "/staff", label: "Staff" });
    }

    if (canAccessWellbeingDashboard(accessLevel) && !restrictedNav.some((r) => r.path === "/wellbeing")) {
        const reportsIndex = restrictedNav.findIndex((r) => r.path === "/reports");
        restrictedNav.splice(
            reportsIndex >= 0 ? reportsIndex + 1 : restrictedNav.length,
            0,
            { path: "/wellbeing", label: "Wellbeing" }
        );
    }

    if (canAccessUserSettings(accessLevel)) {
        return [
            ...restrictedNav,
            STAFF_SETTINGS_ROUTE,
            ...getOrgAccountRoutes(accessLevel),
        ];
    }

    return restrictedNav;
}
