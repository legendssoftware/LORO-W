import Image from 'next/image';
import { cn } from '@/lib/utils';

type AssistantMarkProps = {
  className?: string;
};

/** Parrot app mark used as the assistant launcher and chat identity. */
export function AssistantMark({ className }: AssistantMarkProps) {
  return (
    <Image
      src="/logo-p-sm.png"
      alt=""
      width={56}
      height={40}
      className={cn('h-8 w-auto object-contain', className)}
    />
  );
}
