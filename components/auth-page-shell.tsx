'use client';

import Image from 'next/image';
import { BrandMark } from '@/components/brand-mark';
import { LanguageSwitcher } from '@/components/language-switcher';
import { LANDING_IMAGES } from '@/lib/landing-images';

/**
 * Full-page shell for auth routes: sign-in, sign-up, forgot-password, verify-otp, new-password.
 * Content is centered when it fits. When the form is taller than the viewport, auto margins
 * collapse so the page starts at the top and scrolls to the submit button (phones, short windows).
 */
export function AuthPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-svh w-full">
      <Image
        src={LANDING_IMAGES.heroAbstract}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
        aria-hidden
      />
      <div className="pointer-events-none fixed inset-0 bg-black/70" aria-hidden />
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <LanguageSwitcher id="auth-language" />
      </div>
      <div className="relative z-10 flex min-h-svh flex-col px-4 pt-16 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <div className="my-auto flex w-full flex-col items-center">
          <BrandMark
            className="mb-6"
            priority
            wordmarkClassName="text-2xl font-medium tracking-tight text-white"
            imageClassName="h-10 w-auto"
          />
          {children}
        </div>
      </div>
    </div>
  );
}
