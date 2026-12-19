"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { PanelLeft, X } from "lucide-react";

import { NAVIGATION_TOUR_PAUSE_EVENT } from "@/lib/navigation-tour-storage";
import { cn } from "@/lib/utils";
import { MODAL_OVERLAY_CLASS } from "@/lib/modal-overlay";
import {
  zAboveLeafletFullscreen,
  zAboveLeafletFullscreenPanel,
  zAboveLeafletFullscreenThemeToggle,
} from "@/lib/z-index";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "16rem";
const SIDEBAR_HOVER_CLOSE_DELAY_MS = 300;

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}

function SidebarProvider({
  defaultOpen = false,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  const [_open, _setOpen] = React.useState(defaultOpen);
  const open = openProp ?? _open;
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        _setOpen(openState);
      }
      if (typeof document !== "undefined") {
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
      }
    },
    [setOpenProp, open]
  );

  const toggleSidebar = React.useCallback(() => {
    return isMobile
      ? setOpenMobile((prev) => !prev)
      : setOpen((prev) => !prev);
  }, [isMobile, setOpen, setOpenMobile]);

  const closeSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile(false);
    } else {
      setOpen(false);
    }
  }, [isMobile, setOpen, setOpenMobile]);

  const state = open ? "expanded" : "collapsed";

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      closeSidebar,
    }),
    [
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      closeSidebar,
    ]
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-mobile": SIDEBAR_WIDTH_MOBILE,
              ...style,
            } as React.CSSProperties
          }
          className={cn(
            "group/sidebar-wrapper flex min-h-svh w-full",
            className
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}

function Sidebar({
  side = "left",
  collapsible = "offcanvas",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  collapsible?: "offcanvas" | "icon" | "none";
}) {
  const { isMobile, state, openMobile, setOpenMobile, closeSidebar } =
    useSidebar();
  const isExpanded = state === "expanded";

  React.useEffect(() => {
    if (isMobile || !isExpanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Keep the menu open while a driver.js tour is highlighting it.
      if (document.body.classList.contains("driver-active")) return;
      closeSidebar();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobile, isExpanded, closeSidebar]);

  const leaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const cancelLeaveClose = React.useCallback(() => {
    if (!leaveTimerRef.current) return;
    clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = null;
  }, []);

  /** Desktop only: close the overlay once a mouse pointer leaves the panel (grace delay avoids accidental closes). */
  const handlePointerLeave = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse" || !isExpanded) return;
      if (document.body.classList.contains("driver-active")) return;
      cancelLeaveClose();
      leaveTimerRef.current = setTimeout(() => {
        leaveTimerRef.current = null;
        if (document.body.classList.contains("driver-active")) return;
        closeSidebar();
      }, SIDEBAR_HOVER_CLOSE_DELAY_MS);
    },
    [isExpanded, closeSidebar, cancelLeaveClose]
  );

  React.useEffect(() => {
    if (!isExpanded || isMobile) cancelLeaveClose();
  }, [isExpanded, isMobile, cancelLeaveClose]);

  React.useEffect(() => cancelLeaveClose, [cancelLeaveClose]);

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          data-sidebar="sidebar"
          data-slot="sidebar"
          side={side}
          showCloseButton={false}
          overlayClassName={zAboveLeafletFullscreen}
          className={cn(
            "bg-sidebar text-sidebar-foreground w-full max-w-full p-0 [&>button]:hidden",
            zAboveLeafletFullscreenPanel,
          )}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Navigation menu.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full min-h-0 w-full flex-col items-center overflow-hidden text-center">
            {children}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      className={cn(
        "group peer text-sidebar-foreground hidden md:block",
        "transition-[margin,width] duration-200 ease-linear",
        zAboveLeafletFullscreenPanel,
      )}
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-side={side}
      data-slot="sidebar"
    >
      {/* Kept mounted so it can fade out as well as in (CSS only — no framer-motion on app chrome) */}
      <button
        type="button"
        aria-label="Close sidebar"
        aria-hidden={!isExpanded}
        tabIndex={isExpanded ? 0 : -1}
        onClick={closeSidebar}
        className={cn(
          "fixed inset-0 cursor-pointer transition-opacity duration-300 ease-out motion-reduce:transition-none",
          zAboveLeafletFullscreen,
          MODAL_OVERLAY_CLASS,
          isExpanded ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      {/* No gap in document flow: sidebar overlays content, never cuts page width */}
      <div
        data-slot="sidebar-gap"
        className="relative w-0 shrink-0 bg-transparent"
        aria-hidden
      />
      <div
        data-slot="sidebar-container"
        aria-hidden={!isExpanded}
        className={cn(
          "fixed top-3 bottom-3 hidden flex-col rounded-2xl shadow-2xl md:flex",
          "transition-[transform,opacity,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          zAboveLeafletFullscreenPanel,
          side === "left" ? "left-3 origin-left" : "right-3 origin-right",
          isExpanded
            ? "visible translate-x-0 scale-100 opacity-100"
            : cn(
                "invisible pointer-events-none scale-[0.98] opacity-0",
                side === "left"
                  ? "-translate-x-[calc(100%+0.75rem)]"
                  : "translate-x-[calc(100%+0.75rem)]",
              ),
          className
        )}
        style={{ width: "var(--sidebar-width)" }}
        onPointerEnter={cancelLeaveClose}
        onPointerLeave={handlePointerLeave}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="bg-sidebar flex h-full w-full flex-col overflow-hidden rounded-2xl border border-sidebar-border"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar, closeSidebar, open, openMobile, isMobile } =
    useSidebar();
  const isOpen = isMobile ? openMobile : open;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (isOpen && document.body.dataset.navTour === "active") {
      window.dispatchEvent(new Event(NAVIGATION_TOUR_PAUSE_EVENT));
      return;
    }
    if (isOpen) {
      closeSidebar();
    } else {
      toggleSidebar();
    }
  };

  return (
    <button
      type="button"
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      className={cn(
        "inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        isOpen &&
          "rounded-full border border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300",
        className
      )}
      onClick={handleClick}
      aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
      {...props}
    >
      {isOpen ? (
        <X className="size-5" />
      ) : (
        <PanelLeft className="size-5" />
      )}
    </button>
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn(
        "flex shrink-0 flex-col gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]",
        className
      )}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn(
        "flex shrink-0 flex-col gap-2 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        className
      )}
      {...props}
    />
  );
}

function SidebarThemeToggle({ className }: { className?: string } = {}) {
  return (
    <div
      data-slot="sidebar-theme-toggle"
      data-tour="nav-theme"
      className={cn("relative", zAboveLeafletFullscreenThemeToggle, className)}
    >
      <ModeToggle contentClassName={zAboveLeafletFullscreenThemeToggle} />
    </div>
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-2 overflow-auto",
        className
      )}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  );
}

function SidebarGroupLabel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={cn(
        "flex h-8 w-full shrink-0 items-center justify-center px-2 text-center text-xs font-medium text-sidebar-foreground/60 md:justify-start md:text-left",
        className
      )}
      {...props}
    />
  );
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-1", className)}
      {...props}
    />
  );
}

function SidebarMenuItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  );
}

const sidebarMenuButtonVariants = cva(
  "peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-lg p-2 text-left text-sm outline-none ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:bg-purple-500/10 data-[active=true]:font-medium data-[active=true]:text-sidebar-foreground dark:data-[active=true]:bg-purple-400/15 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        outline:
          "bg-background shadow-[0_0_0_1px_hsl(var(--sidebar-border))] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const { isMobile, state } = useSidebar();

  const buttonProps = {
    "data-slot": "sidebar-menu-button",
    "data-sidebar": "menu-button",
    "data-active": isActive,
    className: cn(sidebarMenuButtonVariants({ variant, size }), className),
    ...props,
  };

  const button = asChild ? (
    <Slot {...buttonProps} />
  ) : (
    <button {...buttonProps} />
  );

  if (!tooltip) {
    return button;
  }

  const tooltipProps =
    typeof tooltip === "string" ? { children: tooltip } : tooltip;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltipProps}
      />
    </Tooltip>
  );
}

export {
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
  SidebarProvider,
  SidebarThemeToggle,
  SidebarTrigger,
  useSidebar,
};
