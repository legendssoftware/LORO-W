import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ListThumbnailProps {
  /** Image URL; falls back to `icon` when missing. */
  src?: string | null;
  alt: string;
  icon: LucideIcon;
  /** Round avatar style instead of a rounded square. */
  avatar?: boolean;
  className?: string;
}

/** Small 40px thumbnail for list-view rows (item image, avatar, or icon tile). */
export function ListThumbnail({ src, alt, icon: Icon, avatar = false, className }: ListThumbnailProps) {
  const shape = avatar ? 'rounded-full' : 'rounded-md';
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote URLs of unknown hosts
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={cn('size-10 shrink-0 border border-border object-cover', shape, className)}
      />
    );
  }
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center bg-muted text-muted-foreground',
        shape,
        className
      )}
      aria-hidden
    >
      <Icon className="size-5" />
    </span>
  );
}
