'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  useAuth,
  useClerk,
  useUser,
} from '@clerk/nextjs';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { format } from 'date-fns';
import { LogOut, Menu, Sparkles, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useNavIntelCounts, useSessionSync } from '@/api/hooks';
import {
  formatNavIntelBadge,
  NAV_INTEL_SECTIONS,
  type NavIntelSection,
} from '@/api/endpoints/nav-intel';
import { useSignOut } from '@/hooks/use-sign-out';
import { useAppHealth } from '@/hooks/use-app-health';
import {
  LORO_SALES_BENCHMARKS_DISMISSED_SESSION_ID_KEY,
  LORO_WELCOME_SHOWN_SESSION_KEY,
} from '@/lib/client-session-keys';
import { isGeneralWorkerWorkforce } from '@/lib/workforce-guards';
import { isClientPortalUser } from '@/lib/access';
import { headerNavFallbackKey, headerNavKey } from '@/lib/header-page-title';
import { useSidebar } from '@/components/ui/sidebar';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AppHealthTone } from '@/lib/app-health';

const SIDEBAR_HOVER_OPEN_MS = 200;

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMountedSnapshot(): boolean {
  return true;
}

function getServerMountedSnapshot(): boolean {
  return false;
}

function subscribeToMinute(onStoreChange: () => void): () => void {
  const timer = window.setInterval(onStoreChange, 60_000);
  return () => window.clearInterval(timer);
}

function getTodayLabelSnapshot(): string {
  return format(new Date(), 'MMM d');
}

function getTodayLabelServerSnapshot(): string {
  return '';
}

const NEEDS_YOU_PATH: Record<NavIntelSection, string> = {
  claims: '/claims',
  approvals: '/approvals',
  staff: '/staff',
  planning: '/planning',
  deliveries: '/deliveries',
};

function HeaderAppMark() {
  return (
    <span
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background"
      aria-hidden
    >
      <span className="grid grid-cols-2 gap-0.5">
        <span className="size-1.5 rounded-[2px] bg-background" />
        <span className="size-1.5 rounded-[2px] bg-background" />
        <span className="size-1.5 rounded-[2px] bg-background" />
        <span className="size-1.5 rounded-[2px] bg-background" />
      </span>
    </span>
  );
}

function healthLabelKey(tone: AppHealthTone): 'header.live' | 'header.down' | 'header.offline' {
  switch (tone) {
    case 'good':
      return 'header.live';
    case 'bad':
      return 'header.down';
    case 'offline':
      return 'header.offline';
    default: {
      const _exhaustive: never = tone;
      return _exhaustive;
    }
  }
}

function healthHintKey(
  tone: AppHealthTone,
): 'header.statusGood' | 'header.statusBad' | 'header.statusOffline' {
  switch (tone) {
    case 'good':
      return 'header.statusGood';
    case 'bad':
      return 'header.statusBad';
    case 'offline':
      return 'header.statusOffline';
    default: {
      const _exhaustive: never = tone;
      return _exhaustive;
    }
  }
}

function HeaderLiveStatus() {
  const { t } = useTranslation('common');
  const { tone, checking } = useAppHealth();
  const todayLabel = useSyncExternalStore(
    subscribeToMinute,
    getTodayLabelSnapshot,
    getTodayLabelServerSnapshot,
  );
  const isGood = tone === 'good';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm text-foreground"
          aria-live="polite"
        >
          <Sparkles className="size-3.5 text-muted-foreground" aria-hidden />
          <span className="whitespace-nowrap">{todayLabel}</span>
          <span
            className={cn(
              'size-1.5 rounded-full transition-colors duration-700',
              checking ? 'bg-muted-foreground' : isGood ? 'bg-status-good' : 'bg-status-bad',
            )}
            aria-hidden
          />
          <span
            className={cn(
              'transition-colors duration-700',
              checking ? 'text-muted-foreground' : isGood ? 'text-status-good' : 'text-status-bad',
            )}
          >
            {checking ? t('header.checking') : t(healthLabelKey(tone))}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent>{checking ? t('header.checking') : t(healthHintKey(tone))}</TooltipContent>
    </Tooltip>
  );
}

function HeaderNeedsYou({ enabled, className }: { enabled: boolean; className?: string }) {
  const { t } = useTranslation(['common', 'screens']);
  const query = useNavIntelCounts({ enabled });
  const summary = useMemo(() => {
    const counts = query.data;
    if (!counts) return null;
    let total = 0;
    let top: NavIntelSection | null = null;
    let topCount = 0;
    for (const section of NAV_INTEL_SECTIONS) {
      const count = counts[section] ?? 0;
      total += count;
      if (count > topCount) {
        top = section;
        topCount = count;
      }
    }
    if (!top || total <= 0) return null;
    return { section: top, total, badge: formatNavIntelBadge(total) };
  }, [query.data]);

  if (!enabled || !summary) return null;

  return (
    <Link
      href={NEEDS_YOU_PATH[summary.section]}
      className={cn(
        'inline-flex h-9 max-w-full items-center gap-2 rounded-full border border-border bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
        className,
      )}
    >
      <span className="truncate">
        {t('header.needsYou')}{' '}
        <span className="font-medium text-foreground">
          {t(`dashboardHome.needs.${summary.section}`, { ns: 'screens' })}
        </span>
      </span>
      {summary.badge ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-status-bad px-1.5 text-[10px] font-semibold leading-none text-white">
          {summary.badge}
        </span>
      ) : null}
    </Link>
  );
}

function HeaderSignOutButton({
  onSignOut,
  className,
}: {
  onSignOut: () => void;
  className?: string;
}) {
  const { t } = useTranslation('common');
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={t('signOut')}
      className={cn(
        'size-9 rounded-lg border-destructive bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive',
        className,
      )}
      onClick={onSignOut}
    >
      <LogOut data-icon="inline-start" className="animate-header-logout text-destructive" />
    </Button>
  );
}

export function AppHeader() {
  const { sessionId } = useAuth();
  const { isLoaded, isSignedIn, user } = useUser();
  const { openUserProfile } = useClerk();
  const { performSignOut } = useSignOut();
  const welcomeShown = useRef(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const isProfileMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { backendUserData } = useSessionSync();
  const { toggleSidebar, setOpen, open, openMobile, isMobile } = useSidebar();
  const sidebarOpen = isMobile ? openMobile : open;
  const sidebarHoverTimerRef = useRef<number | null>(null);
  const { t } = useTranslation(['common', 'nav']);
  const pathname = usePathname();
  const profileUser = isProfileMounted ? user : undefined;
  const isClient = isClientPortalUser(backendUserData?.accessLevel);
  const displayName =
    profileUser?.firstName ?? profileUser?.fullName ?? backendUserData?.name ?? t('user');
  const pageTitle =
    pathname === '/dashboard' || !pathname
      ? t('header.dashboard')
      : t(headerNavKey(pathname), {
          ns: 'nav',
          defaultValue: t(headerNavFallbackKey(pathname), { ns: 'nav', defaultValue: t('header.dashboard') }),
        });

  const clearSidebarHoverTimer = () => {
    if (sidebarHoverTimerRef.current == null) return;
    window.clearTimeout(sidebarHoverTimerRef.current);
    sidebarHoverTimerRef.current = null;
  };

  const handleSidebarIconMouseEnter = () => {
    if (isMobile || sidebarOpen) return;
    clearSidebarHoverTimer();
    sidebarHoverTimerRef.current = window.setTimeout(() => {
      sidebarHoverTimerRef.current = null;
      setOpen(true);
    }, SIDEBAR_HOVER_OPEN_MS);
  };

  const handleBrandClick = () => {
    if (sidebarOpen) return;
    clearSidebarHoverTimer();
    toggleSidebar();
  };

  useEffect(() => {
    return () => {
      if (sidebarHoverTimerRef.current != null) {
        window.clearTimeout(sidebarHoverTimerRef.current);
      }
    };
  }, []);

  const handleSignOut = () => {
    setIsSigningOut(true);
    void performSignOut();
  };

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user || welcomeShown.current) return;
    if (
      typeof window !== 'undefined' &&
      sessionStorage.getItem(LORO_WELCOME_SHOWN_SESSION_KEY)
    )
      return;

    const skipBenchmarksDismissWait = isGeneralWorkerWorkforce(backendUserData?.workforceType);
    if (!skipBenchmarksDismissWait && typeof window !== 'undefined' && isSignedIn) {
      try {
        if (!sessionId) {
          return;
        }
        const dismissedFor = sessionStorage.getItem(LORO_SALES_BENCHMARKS_DISMISSED_SESSION_ID_KEY);
        if (dismissedFor !== sessionId) {
          return;
        }
      } catch {
        // storage unavailable — allow toast below
      }
    }

    welcomeShown.current = true;
    sessionStorage.setItem(LORO_WELCOME_SHOWN_SESSION_KEY, '1');
    const name =
      user.fullName ?? user.firstName ?? user.primaryEmailAddress?.emailAddress ?? 'there';
    toast(t('welcomeBack', { name, defaultValue: `Welcome back, ${name}!` }), {
      icon: '✨',
      duration: 4000,
    });
  }, [isLoaded, isSignedIn, user, sessionId, backendUserData?.workforceType, t]);

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-[80] border-b border-border bg-background px-3 py-2.5 sm:px-4',
          isMobileMenuOpen && 'bg-background/95 backdrop-blur-md',
        )}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <SignedIn>
              {sidebarOpen ? (
                <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
                  <HeaderAppMark />
                  <span className="truncate text-sm font-semibold tracking-tight">LORO</span>
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={t('openSidebar')}
                  onClick={handleBrandClick}
                  onMouseEnter={handleSidebarIconMouseEnter}
                  onMouseLeave={clearSidebarHoverTimer}
                  className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <HeaderAppMark />
                  <span className="truncate text-sm font-semibold tracking-tight">LORO</span>
                </button>
              )}
            </SignedIn>
            <SignedOut>
              <Link href="/" className="flex items-center gap-2">
                <HeaderAppMark />
                <span className="text-sm font-semibold tracking-tight">LORO</span>
              </Link>
            </SignedOut>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span className="hidden truncate text-sm text-muted-foreground sm:inline">{pageTitle}</span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <div className="hidden md:block">
              <HeaderLiveStatus />
            </div>
            <SignedIn>
              <HeaderNeedsYou
                enabled={Boolean(isLoaded && isSignedIn && !isClient)}
                className="hidden md:inline-flex"
              />
            </SignedIn>
            <div className="hidden md:block">
              <LanguageSwitcher variant="header" />
            </div>

            <SignedOut>
              <SignInButton mode="modal">
                <Button variant="ghost" size="sm">
                  {t('signIn')}
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button size="sm">{t('signUp')}</Button>
              </SignUpButton>
            </SignedOut>

            <SignedIn>
              <button
                type="button"
                data-tour="header-user-profile"
                onClick={() => openUserProfile?.()}
                aria-label={
                  profileUser?.fullName || profileUser?.firstName
                    ? `${profileUser.fullName ?? profileUser.firstName}. ${t('manageAccount')}`
                    : t('manageAccount')
                }
                className="hidden items-center gap-2 rounded-full py-0.5 pr-1 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex"
              >
                <Avatar className="size-8 shrink-0">
                  <AvatarImage src={profileUser?.imageUrl} alt="" />
                  <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                    {(displayName?.[0] ?? 'U').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-28 truncate text-sm font-medium">{displayName}</span>
              </button>
              <HeaderSignOutButton onSignOut={handleSignOut} className="hidden sm:inline-flex" />
            </SignedIn>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={
                isMobileMenuOpen
                  ? t('closeMenu', { defaultValue: 'Close menu' })
                  : t('openMenu', { defaultValue: 'Open menu' })
              }
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((o) => !o)}
            >
              {isMobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        <div className="mt-2 flex justify-center md:hidden">
          <SignedIn>
            <HeaderNeedsYou enabled={Boolean(isLoaded && isSignedIn && !isClient)} />
          </SignedIn>
        </div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.button
              type="button"
              aria-label={t('closeMenu', { defaultValue: 'Close menu' })}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] bg-foreground/35 backdrop-blur-[2px] md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('openMenu', { defaultValue: 'Menu' })}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="fixed left-3 right-3 top-[4.25rem] z-[75] origin-top md:hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] ring-1 ring-black/5 dark:ring-white/10">
                <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
                  <HeaderLiveStatus />
                  <SignedIn>
                    <HeaderNeedsYou enabled={Boolean(isLoaded && isSignedIn && !isClient)} />
                  </SignedIn>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
                  <p className="font-body text-sm font-medium text-foreground">
                    {t('language', { defaultValue: 'Language' })}
                  </p>
                  <LanguageSwitcher id="app-header-mobile-language" variant="flat" />
                </div>

                <SignedIn>
                  <div className="flex flex-col gap-3 p-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openUserProfile?.();
                      }}
                      aria-label={
                        profileUser?.fullName || profileUser?.firstName
                          ? `${profileUser.fullName ?? profileUser.firstName}. ${t('manageAccount')}`
                          : t('manageAccount')
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-muted"
                    >
                      <Avatar className="size-10 shrink-0">
                        <AvatarImage src={profileUser?.imageUrl} alt="" />
                        <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                          {(displayName?.[0] ?? 'U').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{displayName}</span>
                    </button>
                    <Button
                      variant="outline"
                      className="w-full justify-center gap-2 border-destructive bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleSignOut();
                      }}
                    >
                      <LogOut data-icon="inline-start" className="animate-header-logout text-destructive" />
                      {t('signOut')}
                    </Button>
                  </div>
                </SignedIn>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Dialog open={isSigningOut} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="z-[9999] bg-black"
          className="z-[9999] flex min-w-[280px] max-w-[calc(100%-2rem)] items-center justify-center rounded-lg border-0 bg-black px-8 py-6 text-center text-white shadow-xl left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <DialogTitle className="text-lg font-medium text-white">
            {t('signingOut')}
          </DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  );
}
