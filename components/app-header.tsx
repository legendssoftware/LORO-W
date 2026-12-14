'use client';

import { useEffect, useRef, useState } from 'react';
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
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { LayoutDashboardIcon, MenuIcon, PowerIcon, XIcon } from '@/lib/icons';
import { useSessionSync } from '@/api/hooks';
import { useSignOut } from '@/hooks/use-sign-out';
import {
  LORO_SALES_BENCHMARKS_DISMISSED_SESSION_ID_KEY,
  LORO_WELCOME_SHOWN_SESSION_KEY,
} from '@/lib/client-session-keys';
import { isGeneralWorkerWorkforce } from '@/lib/workforce-guards';
import { useSidebar } from '@/components/ui/sidebar';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const SIDEBAR_HOVER_OPEN_MS = 200;

export function AppHeader() {
  const { sessionId } = useAuth();
  const { isLoaded, isSignedIn, user } = useUser();
  const { openUserProfile } = useClerk();
  const { performSignOut } = useSignOut();
  const welcomeShown = useRef(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  // User resource is absent in Clerk's SSR auth snapshot, so reading it on the first client paint mismatches the server HTML.
  const [isProfileMounted, setIsProfileMounted] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { backendUserData } = useSessionSync();
  const { toggleSidebar, setOpen, open, openMobile, isMobile } = useSidebar();
  const sidebarOpen = isMobile ? openMobile : open;
  const sidebarHoverTimerRef = useRef<number | null>(null);
  const { t } = useTranslation(['common', 'nav']);
  const profileUser = isProfileMounted ? user : undefined;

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

  const handleSidebarIconClick = () => {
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
    setIsProfileMounted(true);
  }, []);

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

    // Sales benchmarks dialog on /dashboard is the welcome for that session; skip toast until dismissed for this Clerk session.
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
          'sticky top-0 z-[80] flex items-center justify-between bg-transparent px-4 py-3',
          isMobileMenuOpen && 'bg-background/80 backdrop-blur-md',
        )}
      >
        <SignedIn>
          {sidebarOpen ? (
            <div className="size-9 shrink-0" aria-hidden />
          ) : (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('openSidebar')}
              onClick={handleSidebarIconClick}
              onMouseEnter={handleSidebarIconMouseEnter}
              onMouseLeave={clearSidebarHoverTimer}
              className="shrink-0"
            >
              <LayoutDashboardIcon className="size-6" />
            </Button>
          )}
        </SignedIn>
        <SignedOut>
          <Link href="/" className="text-xl font-bold text-foreground">
            {t('home')}
          </Link>
        </SignedOut>

        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
          {/* Language stays inline from md up; smaller screens use the floating menu */}
          <div className="hidden md:block">
            <LanguageSwitcher />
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
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={isMobileMenuOpen ? t('closeMenu', { defaultValue: 'Close menu' }) : t('openMenu', { defaultValue: 'Open menu' })}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((o) => !o)}
            >
              {isMobileMenuOpen ? (
                <XIcon size={22} className="size-5" />
              ) : (
                <MenuIcon size={22} className="size-5" />
              )}
            </Button>
          </SignedOut>

          <SignedIn>
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                data-tour="header-user-profile"
                onClick={() => openUserProfile?.()}
                aria-label={
                  profileUser?.fullName || profileUser?.firstName
                    ? `${profileUser.fullName ?? profileUser.firstName}. ${t('manageAccount')}`
                    : t('manageAccount')
                }
                className="rounded-full transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openUserProfile?.();
                  }
                }}
              >
                <Avatar className="size-9 shrink-0">
                  <AvatarImage
                    src={profileUser?.imageUrl}
                    alt=""
                  />
                  <AvatarFallback className="text-xs">
                    {profileUser?.firstName?.[0]}
                    {profileUser?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('signOut')}
                className="hidden shrink-0 text-red-600 hover:bg-transparent hover:text-red-700 dark:hover:text-red-400 sm:inline-flex"
                onClick={handleSignOut}
              >
                <PowerIcon className="size-5" />
              </Button>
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
                {isMobileMenuOpen ? (
                  <XIcon size={22} className="size-5" />
                ) : (
                  <MenuIcon size={22} className="size-5" />
                )}
              </Button>
            </div>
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
                  <p className="font-body text-sm font-medium text-foreground">
                    {t('language', { defaultValue: 'Language' })}
                  </p>
                  <LanguageSwitcher id="app-header-mobile-language" variant="flat" />
                </div>

                <SignedIn>
                  <div className="space-y-3 p-3 sm:hidden">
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
                      className="flex w-full items-center justify-center rounded-xl px-3 py-2 transition-colors hover:bg-muted"
                    >
                      <Avatar className="size-10 shrink-0">
                        <AvatarImage
                          src={profileUser?.imageUrl}
                          alt=""
                        />
                        <AvatarFallback className="text-xs">
                          {profileUser?.firstName?.[0]}
                          {profileUser?.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                    <Button
                      variant="outline"
                      className="w-full justify-center gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-500/30 dark:hover:bg-red-500/10"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleSignOut();
                      }}
                    >
                      <PowerIcon className="size-4" />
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
          className="z-[9999] flex min-w-[280px] max-w-[calc(100%-2rem)] items-center justify-center bg-black text-white rounded-lg px-8 py-6 shadow-xl border-0 text-center left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <DialogTitle className="text-white text-lg font-medium">
            {t('signingOut')}
          </DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  );
}
