'use client';

import Link from 'next/link';
import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import type Vapi from '@vapi-ai/web';
import { motion, AnimatePresence } from 'framer-motion';
import { HeadsetIcon, MenuIcon, PhoneCallIcon, XIcon } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/brand-mark';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ModeToggle } from '@/components/mode-toggle';
import { showSuccessToast, showErrorToast } from '@/lib/utils/toast-helpers';
import { handleVapiError, retryVapiOperation } from '@/lib/utils/vapi-error-handler';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const CALL_MAX_DURATION_MS =
  parseInt(process.env.NEXT_PUBLIC_MAX_CALL_DURATION_MINUTES ?? '5', 10) * 60 * 1000;
const WARNING_TIME_REMAINING_MS =
  parseInt(process.env.NEXT_PUBLIC_CALL_WARNING_SECONDS ?? '60', 10) * 1000;

type LandingSiteHeaderProps = {
  productHref?: string;
  solutionsHref?: string;
};

export function LandingSiteHeader({
  productHref = '#features',
  solutionsHref = '#solutions',
}: LandingSiteHeaderProps) {
  const { t } = useTranslation('marketing');
  const [isCallActive, setIsCallActive] = useState(false);
  const [isCallInitializing, setIsCallInitializing] = useState(false);
  const [demoVapi, setDemoVapi] = useState<Vapi | null>(null);
  const [connectionError, setConnectionError] = useState<Error | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const vapiInitRef = useRef<Promise<Vapi | null> | null>(null);
  const callStartTimeRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const warningShownRef = useRef(false);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else document.body.style.overflow = 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const formattedTimeRemaining = useMemo(() => {
    if (timeRemaining === null) return null;
    const totalSeconds = Math.ceil(timeRemaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [timeRemaining]);

  const stopCallTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    callStartTimeRef.current = null;
    setTimeRemaining(null);
    warningShownRef.current = false;
  }, []);

  const endDemoCall = useCallback(() => {
    if (!demoVapi) return;
    if (!isCallActive) {
      setIsCallInitializing(false);
      return;
    }
    try {
      demoVapi.stop();
      stopCallTimer();
    } catch (error) {
      handleVapiError(error, toast, { silent: true });
      setIsCallActive(false);
      setIsCallInitializing(false);
      stopCallTimer();
    }
  }, [demoVapi, isCallActive, stopCallTimer]);

  const startCallTimer = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    warningShownRef.current = false;
    callStartTimeRef.current = Date.now();
    setTimeRemaining(CALL_MAX_DURATION_MS);
    timerIntervalRef.current = setInterval(() => {
      if (!callStartTimeRef.current) return;
      const elapsed = Date.now() - callStartTimeRef.current;
      const remaining = Math.max(0, CALL_MAX_DURATION_MS - elapsed);
      setTimeRemaining(remaining);
      if (remaining <= WARNING_TIME_REMAINING_MS && !warningShownRef.current) {
        warningShownRef.current = true;
        toast('1 minute remaining in your call', {
          duration: 4000,
          position: 'bottom-center',
          icon: '⏱️',
        });
      }
      if (remaining <= 0) {
        toast('Call time limit reached (5 minutes)', {
          duration: 4000,
          position: 'bottom-center',
          icon: '⏰',
        });
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
        endDemoCall();
      }
    }, 1000);
  }, [endDemoCall]);

  const ensureDemoVapi = useCallback(async (): Promise<Vapi | null> => {
    if (demoVapi) return demoVapi;
    if (vapiInitRef.current) return vapiInitRef.current;

    vapiInitRef.current = (async () => {
      try {
        const apiKey = process.env.NEXT_PUBLIC_VAPI_KEY;
        if (!apiKey) throw new Error('Vapi API key not defined');
        const { default: VapiClient } = await import('@vapi-ai/web');
        const vapi = new VapiClient(apiKey);
        vapi.on('call-start', () => {
          setIsCallActive(true);
          setIsCallInitializing(false);
          setConnectionError(null);
          startCallTimer();
          showSuccessToast('Connected to Loro AI Assistant', toast);
        });
        vapi.on('call-end', () => {
          setIsCallActive(false);
          setConnectionError(null);
          stopCallTimer();
          showSuccessToast('Call ended. Thank you!', toast);
        });
        vapi.on('error', (error) => {
          setIsCallInitializing(false);
          setIsCallActive(false);
          stopCallTimer();
          setConnectionError(error instanceof Error ? error : new Error(String(error)));
          handleVapiError(error, toast);
        });
        setDemoVapi(vapi);
        return vapi;
      } catch (error) {
        vapiInitRef.current = null;
        setConnectionError(error instanceof Error ? error : new Error(String(error)));
        handleVapiError(error, toast);
        return null;
      }
    })();

    return vapiInitRef.current;
  }, [demoVapi, startCallTimer, stopCallTimer]);

  useEffect(() => {
    return () => {
      stopCallTimer();
      if (demoVapi) {
        try {
          demoVapi.stop();
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [demoVapi, stopCallTimer]);

  const startDemoCall = async () => {
    const vapi = await ensureDemoVapi();
    if (!vapi) {
      showErrorToast('Call feature not available', toast);
      return;
    }
    if (isCallActive) {
      toast('Call is already ongoing', { duration: 2000, position: 'bottom-center', icon: 'ℹ️' });
      return;
    }
    setIsCallInitializing(true);
    setConnectionError(null);
    showSuccessToast('Initiating call. Connecting...', toast);
    try {
      const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;
      if (!assistantId) throw new Error('Assistant ID not found');
      await retryVapiOperation(() => vapi.start(assistantId), 2, toast, {
        onRetry: () => setIsCallInitializing(true),
      });
    } catch {
      setIsCallInitializing(false);
    }
  };

  const retryDemoCall = () => {
    if (isCallActive || isCallInitializing) return;
    setConnectionError(null);
    startDemoCall();
  };

  const supportCallButton = isCallActive ? (
    <Button
      variant="ghost"
      size="icon"
      onClick={endDemoCall}
      aria-label={`${t('header.endCall')}${formattedTimeRemaining ? ` ${formattedTimeRemaining}` : ''}`}
      title={`${t('header.endCall')}${formattedTimeRemaining ? ` (${formattedTimeRemaining})` : ''}`}
      className="text-red-600 hover:bg-red-500/10 hover:text-red-500 dark:text-red-400"
    >
      <PhoneCallIcon size={20} className="size-5" />
      <span className="sr-only">{t('header.endCall')}</span>
    </Button>
  ) : connectionError ? (
    <Button
      variant="ghost"
      size="icon"
      onClick={retryDemoCall}
      aria-label={t('header.retryCall')}
      title={t('header.retryCall')}
      className="text-amber-600 hover:bg-amber-500/10 hover:text-amber-500 dark:text-amber-400"
    >
      <HeadsetIcon size={20} className="size-5" />
      <span className="sr-only">{t('header.retryCall')}</span>
    </Button>
  ) : (
    <Button
      variant="ghost"
      size="icon"
      onClick={startDemoCall}
      disabled={isCallInitializing}
      aria-label={isCallInitializing ? t('header.connecting') : t('header.supportCall')}
      title={isCallInitializing ? t('header.connecting') : t('header.supportCall')}
      className="text-foreground hover:bg-muted/60"
    >
      <HeadsetIcon size={20} className={`size-5 ${isCallInitializing ? 'animate-pulse' : ''}`} />
      <span className="sr-only">
        {isCallInitializing ? t('header.connecting') : t('header.supportCall')}
      </span>
    </Button>
  );

  const navLinks = [
    { href: productHref, label: t('header.product') },
    { href: solutionsHref, label: t('header.solutions') },
    { href: '/pricing', label: t('footer.pricing') },
    { href: '/blog', label: t('footer.blog') },
  ] as const;

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-[80] transition-colors duration-300',
          isScrolled || isMobileMenuOpen
            ? 'border-b border-border/40 bg-background/55 backdrop-blur-xl supports-[backdrop-filter]:bg-background/40'
            : 'border-b border-transparent bg-transparent',
        )}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="inline-flex"
            >
              <BrandMark
                priority
                wordmarkClassName="text-xl font-normal tracking-tight text-foreground"
              />
            </motion.span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="font-body text-sm font-normal text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ModeToggle />
            {supportCallButton}
            <LanguageSwitcher id="landing-language" variant="flat" />
            <Link
              href="/sign-in"
              className="font-body inline-flex items-center rounded-lg bg-purple-600 px-3 py-1.5 text-sm font-normal text-white transition-colors hover:bg-purple-700"
            >
              {t('header.myAccount')}
            </Link>
          </div>

          <div className="flex items-center md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-label={isMobileMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
              aria-expanded={isMobileMenuOpen}
              className="text-foreground hover:bg-muted/60"
            >
              {isMobileMenuOpen ? (
                <XIcon size={24} className="size-6" />
              ) : (
                <MenuIcon size={24} className="size-6" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile hamburger — floating modal under header */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.button
              type="button"
              aria-label={t('header.closeMenu')}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-[2px] md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('header.openMenu')}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="fixed left-3 right-3 top-[4.75rem] z-[70] origin-top md:hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] ring-1 ring-black/5 dark:ring-white/10">
                <div className="flex items-center gap-1 border-b border-border/60 px-3 py-2.5">
                  <ModeToggle />
                  {supportCallButton}
                  <LanguageSwitcher id="landing-language-mobile" variant="flat" />
                </div>
                <nav className="flex flex-col gap-1 p-3">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="font-body rounded-xl px-4 py-3 text-sm text-foreground/85 transition-colors hover:bg-muted"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    href="/sign-in"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="font-body mt-2 block rounded-xl bg-purple-600 px-4 py-3 text-center text-sm font-normal text-white transition-colors hover:bg-purple-700"
                  >
                    {t('header.myAccount')}
                  </Link>
                </nav>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
