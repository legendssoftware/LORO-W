'use client';

// From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/young-walrus-64
// MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk)

import { useId, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import styles from './assistant-ai-loader.module.css';

const LOADER_PX = 100;

type AssistantAiLoaderProps = {
  /** Visual scale of the 100px source art. */
  size?: number;
  className?: string;
  /** Freeze the expensive CSS filters while the chat dialog is open. */
  paused?: boolean;
};

/** Glowing orb used as the floating assistant button background. */
export function AssistantAiLoader({ size = 1, className, paused = false }: AssistantAiLoaderProps) {
  const maskId = `assistant-ai-clip-${useId().replace(/:/g, '')}`;
  const scaled = LOADER_PX * size;

  return (
    <div
      className={cn(styles.frame, paused && styles.paused, className)}
      style={{ width: scaled, height: scaled }}
      aria-hidden
    >
      <div className={styles.loader} style={{ '--size': String(size) } as CSSProperties}>
        <svg className={styles.svg} width={LOADER_PX} height={LOADER_PX} viewBox="0 0 100 100">
          <defs>
            <mask id={maskId} className={styles.clipping}>
              <polygon points="0,0 100,0 100,100 0,100" fill="black" />
              <polygon points="25,25 75,25 50,75" fill="white" />
              <polygon points="50,25 75,75 25,75" fill="white" />
              <polygon points="35,35 65,35 50,65" fill="white" />
              <polygon points="35,35 65,35 50,65" fill="white" />
              <polygon points="35,35 65,35 50,65" fill="white" />
              <polygon points="35,35 65,35 50,65" fill="white" />
            </mask>
          </defs>
        </svg>
        <div
          className={styles.box}
          style={{
            maskImage: `url(#${maskId})`,
            WebkitMaskImage: `url(#${maskId})`,
          }}
        />
      </div>
    </div>
  );
}
