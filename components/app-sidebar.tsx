"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useSessionSync } from "@/api/hooks";
import { usePrefetchDashboardQueries } from "@/api/hooks/use-prefetch-dashboard";
import { usePrefetchStaffQueries } from "@/api/hooks/use-prefetch-staff";
import {
  navIntelSectionForPath,
  useNavIntelCounts,
} from "@/api/hooks/use-nav-intel";
import { formatNavIntelBadge } from "@/api/endpoints/nav-intel";
import {
  canAccessCallRecordings,
  canAccessCompetitors,
  canAccessPerformanceTracker,
  canAccessReports,
  canAccessUserSettings,
  canAccessWellbeingDashboard,
  canAccessDocuments,
  canAccessKnowledge,
  canAccessFeedback,
  canAccessGeofences,
  canAccessLeave,
  canAccessLoyalty,
  canAccessMerchandise,
  canAccessNews,
  canAccessProductsAdmin,
  canAccessResellers,
  canAccessRewards,
  canAccessStoreOperations,
  canAccessUsage,
  canAccessWarnings,
  canManageApprovals,
  canManageSalesTips,
  getAllowedRoutes,
  getClientSidebarRoutes,
  getOrgAccountRoutes,
  isClientPortalUser,
  isStaffDashboardVisible,
  STAFF_SETTINGS_ROUTE,
  STAFF_SIDEBAR_ROUTES,
  type PerformanceAccessUser,
} from "@/lib/access";
import {
  CheckSquareIcon,
  CpuIcon,
  HandshakeIcon,
  KnowledgeIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  SettingsIcon,
  UsersIcon,
  VapiSupportCallIcon,
} from "@/lib/icons";
import {
  BarChart3,
  Building2,
  Camera,
  FileCheck,
  FileText,
  FolderKanban,
  GitBranch,
  Map,
  Boxes,
  Package,
  Receipt,
  Ruler,
  ShoppingBag,
  Swords,
  TrendingUp,
  Truck,
  Store,
  UserCircle,
  Phone,
  HeartPulse,
  Notebook,
  CalendarOff,
  AlertTriangle,
  Files,
  MessageSquare,
  MapPinned,
  Gauge,
  PackagePlus,
  Newspaper,
  Lightbulb,
  Trophy,
  Gift,
  BookOpen,
  ImageIcon,
  PhoneCall,
  IdCard,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FaqModal } from "@/components/faq-modal";
import { useVapiDemoCall } from "@/hooks/use-vapi-demo-call";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarThemeToggle,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { groupNavRoutes } from "@/lib/nav-sections";
import { BrandMark } from "@/components/brand-mark";
import { useTranslation } from "react-i18next";
import { useNavigationTourGateSafe } from "@/contexts/navigation-tour-gate-context";

const ROUTE_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  "/dashboard": LayoutDashboardIcon,
  "/visualiser": Map,
  "/visits": MapPinIcon,
  "/merchandise": Notebook,
  "/calls": Phone,
  "/leads": HandshakeIcon,
  "/card-builder": IdCard,
  "/pipeline": GitBranch,
  "/clients": Building2,
  "/competitors": Swords,
  "/planning": CheckSquareIcon,
  "/claims": Receipt,
  "/takeoff": Ruler,
  "/deliveries": Truck,
  "/store-operations": Store,
  "/assets": Boxes,
  "/approvals": FileCheck,
  "/payslips": FileText,
  "/leave": CalendarOff,
  "/warnings": AlertTriangle,
  "/documents": Files,
  "/knowledge": BookOpen,
  "/feedback": MessageSquare,
  "/geofences": MapPinned,
  "/usage": Gauge,
  "/products": PackagePlus,
  "/news": Newspaper,
  "/sales-tips": Lightbulb,
  "/resellers": Store,
  "/rewards": Trophy,
  "/loyalty": Gift,
  "/reports": BarChart3,
  "/performance": TrendingUp,
  "/staff": UsersIcon,
  "/wellbeing": HeartPulse,
  "/iot": CpuIcon,
  "/iot/cameras": Camera,
  "/settings": SettingsIcon,
  "/banners": ImageIcon,
  "/call-quality": PhoneCall,
  "/store": ShoppingBag,
  "/orders": Package,
  "/projects": FolderKanban,
  "/account": UserCircle,
};

function getSidebarRoutes(profile: PerformanceAccessUser | null | undefined, approvableTypes?: string[] | null) {
  const accessLevel = profile?.accessLevel ?? undefined;

  if (!accessLevel) {
    return getAllowedRoutes(undefined, approvableTypes, profile);
  }

  if (isClientPortalUser(accessLevel)) {
    return getClientSidebarRoutes();
  }

  if (isStaffDashboardVisible(accessLevel)) {
    const staffRoutes = STAFF_SIDEBAR_ROUTES.filter((r) => {
      if (r.path === "/merchandise") return canAccessMerchandise(accessLevel);
      if (r.path === "/store-operations") return canAccessStoreOperations(accessLevel);
      if (r.path === "/calls") return canAccessCallRecordings(accessLevel);
      if (r.path === "/reports") return canAccessReports(accessLevel);
      if (r.path === "/wellbeing") return canAccessWellbeingDashboard(accessLevel);
      if (r.path === "/performance") return canAccessPerformanceTracker(profile);
      if (r.path === "/approvals") return canManageApprovals(accessLevel, approvableTypes);
      if (r.path === "/competitors" || r.path === "/visualiser") {
        return canAccessCompetitors(accessLevel);
      }
      if (r.path === "/leave") return canAccessLeave(accessLevel);
      if (r.path === "/warnings") return canAccessWarnings(accessLevel);
      if (r.path === "/documents") return canAccessDocuments(accessLevel);
      if (r.path === "/knowledge") return canAccessKnowledge(accessLevel);
      if (r.path === "/feedback") return canAccessFeedback(accessLevel);
      if (r.path === "/geofences") return canAccessGeofences(accessLevel);
      if (r.path === "/usage") return canAccessUsage(accessLevel);
      if (r.path === "/products") return canAccessProductsAdmin(accessLevel);
      if (r.path === "/news") return canAccessNews(accessLevel);
      if (r.path === "/sales-tips") return canManageSalesTips(accessLevel);
      if (r.path === "/resellers") return canAccessResellers(accessLevel);
      if (r.path === "/rewards") return canAccessRewards(accessLevel);
      if (r.path === "/loyalty") return canAccessLoyalty(accessLevel);
      return true;
    });
    const accountRoutes = [
      ...(canAccessUserSettings(accessLevel) ? [STAFF_SETTINGS_ROUTE] : []),
      ...getOrgAccountRoutes(accessLevel),
    ];
    return [...staffRoutes, ...accountRoutes];
  }

  return getAllowedRoutes(accessLevel, approvableTypes, profile);
}

export function AppSidebar() {
  const { t } = useTranslation("nav");
  const { t: tCommon } = useTranslation("common");
  const { toursDisabled, restartTours } = useNavigationTourGateSafe();
  const pathname = usePathname();
  const { closeSidebar } = useSidebar();
  const { isSignedIn, isLoaded } = useAuth();
  const [faqOpen, setFaqOpen] = useState(false);
  const { backendUserData: profile } = useSessionSync();
  const prefetchDashboard = usePrefetchDashboardQueries();
  const prefetchStaff = usePrefetchStaffQueries();
  const isClient = isClientPortalUser(profile?.accessLevel);
  const navIntelQuery = useNavIntelCounts({
    enabled: Boolean(isLoaded && isSignedIn && !isClient),
  });
  const {
    startDemoCall,
    endDemoCall,
    retryDemoCall,
    isCallActive,
    isCallInitializing,
    connectionError,
    formattedTimeRemaining,
  } = useVapiDemoCall();

  const handleSupportClick = () => {
    if (isCallActive) endDemoCall();
    else if (connectionError) retryDemoCall();
    else startDemoCall();
  };

  if (!isLoaded || !isSignedIn) return null;

  const routes = getSidebarRoutes(profile, profile?.approvableTypes);
  const sections = groupNavRoutes(routes);
  const routeIcons = ROUTE_ICONS;
  const navIntelCounts = navIntelQuery.data;

  /** Longest matching sidebar path wins so `/iot` does not stay active on `/iot/cameras`. */
  const activeRoutePath = (() => {
    if (!pathname) return null;
    let best: string | null = null;
    for (const route of routes) {
      const matches =
        pathname === route.path || pathname.startsWith(`${route.path}/`);
      if (!matches) continue;
      if (!best || route.path.length > best.length) best = route.path;
    }
    return best;
  })();

  return (
    <>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="relative flex min-h-14 w-full shrink-0 flex-row items-center justify-center border-b border-sidebar-border px-3 md:justify-between md:px-4">
          <BrandMark
            className="min-w-0"
            wordmarkClassName="text-lg font-bold text-sidebar-foreground"
            imageClassName="h-7 w-auto"
          />
          <SidebarTrigger className="absolute right-3 md:static" />
        </SidebarHeader>
        <SidebarContent className="justify-start" data-tour="nav-sidebar">
          {sections.map((section, index) => (
            <SidebarGroup
              key={section.id}
              className="py-1 group-data-[state=expanded]:motion-safe:animate-in group-data-[state=expanded]:motion-safe:fade-in-0 group-data-[state=expanded]:motion-safe:slide-in-from-left-2 group-data-[state=expanded]:motion-safe:duration-300 group-data-[state=expanded]:motion-safe:fill-mode-both"
              style={{ animationDelay: `${Math.min(index, 6) * 30}ms` }}
            >
              <SidebarGroupLabel data-tour={`nav-section-${section.id}`}>
                {t(section.id, { defaultValue: section.id })}
              </SidebarGroupLabel>
              <SidebarGroupContent className="w-full">
                <SidebarMenu className="items-center md:items-stretch">
                  {section.routes.map((route) => {
                    const Icon = routeIcons[route.path];
                    const label = t(route.path.replace(/^\//, ""), {
                      defaultValue: route.label,
                    });
                    const isActive = activeRoutePath === route.path;
                    const intelSection = navIntelSectionForPath(route.path);
                    const badgeLabel =
                      intelSection != null
                        ? formatNavIntelBadge(navIntelCounts?.[intelSection])
                        : null;

                    return (
                      <SidebarMenuItem key={route.path} className="w-full">
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          className="justify-center text-center md:justify-start md:text-left"
                        >
                          <Link
                            href={route.path}
                            data-tour={`nav-link-${route.path}`}
                            onClick={closeSidebar}
                            onPointerEnter={() => {
                              if (route.path === "/dashboard" && !isClient) {
                                prefetchDashboard();
                              }
                              if (route.path === "/staff" && !isClient) {
                                prefetchStaff();
                              }
                            }}
                            className="w-full justify-center md:justify-start"
                          >
                            {Icon && <Icon className="size-5 shrink-0" />}
                            <span className="min-w-0 truncate">{label}</span>
                            {badgeLabel ? (
                              <span
                                className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-semibold leading-none text-white"
                                aria-label={`${badgeLabel} new`}
                              >
                                {badgeLabel}
                              </span>
                            ) : null}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <div className="flex w-full justify-center px-3 py-1 md:justify-start">
            <SidebarThemeToggle />
          </div>
          <Button
            variant="ghost"
            data-tour="nav-faq"
            className="w-full justify-center gap-3 px-3 py-2 text-center text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:justify-start md:text-left"
            aria-label={t("faq")}
            onClick={() => setFaqOpen(true)}
          >
            <KnowledgeIcon className="size-5 shrink-0" />
            {t("faq")}
          </Button>
          {toursDisabled && (
            <Button
              variant="ghost"
              className="w-full justify-center gap-3 px-3 py-2 text-center text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:justify-start md:text-left"
              aria-label={tCommon("restartTours")}
              onClick={restartTours}
            >
              <RotateCcw className="size-5 shrink-0" />
              {tCommon("restartTours")}
            </Button>
          )}
          <Button
            variant="ghost"
            data-tour="nav-support"
            className={cn(
              "w-full justify-center gap-3 px-3 py-2 text-center text-sm font-medium hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:justify-start md:text-left",
              isCallActive && "text-red-500 hover:text-red-600",
              connectionError && "text-amber-500 hover:text-amber-600"
            )}
            aria-label={
              isCallActive
                ? t("endSupportCall")
                : connectionError
                  ? t("retrySupportCall")
                  : t("startSupportCall")
            }
            onClick={handleSupportClick}
            disabled={isCallInitializing}
          >
            <VapiSupportCallIcon className="size-5 shrink-0" />
            {isCallActive
              ? `${t("endCall")}${formattedTimeRemaining ? ` (${formattedTimeRemaining})` : ""}`
              : connectionError
                ? t("retrySupport")
                : isCallInitializing
                  ? t("connecting")
                  : t("support")}
          </Button>
        </SidebarFooter>
      </Sidebar>
      <FaqModal open={faqOpen} onOpenChange={setFaqOpen} />
    </>
  );
}
