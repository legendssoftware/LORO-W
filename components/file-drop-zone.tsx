'use client';

import { useCallback, useRef, useState, type DragEvent, type HTMLAttributes, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';
import { filterFiles, type RejectedFile } from '@/lib/file-accept';

export interface UseFileDropOptions {
  onFiles: (files: File[]) => void;
  accept?: string;
  maxBytes?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** Defaults to a toast per rejected file. */
  onReject?: (rejected: RejectedFile[]) => void;
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

/** Drag handlers + `isDragging` flag for any element that should accept dropped files. */
export function useFileDrop({
  onFiles,
  accept,
  maxBytes,
  multiple = false,
  disabled = false,
  onReject,
}: UseFileDropOptions) {
  const { t } = useTranslation('screens');
  const [isDragging, setIsDragging] = useState(false);
  // dragenter/leave fire for every child, so count them instead of toggling on each event.
  const depth = useRef(0);

  const reportRejected = useCallback(
    (rejected: RejectedFile[]) => {
      if (rejected.length === 0) return;
      if (onReject) {
        onReject(rejected);
        return;
      }
      for (const { file, reason } of rejected) {
        toast.error(
          reason === 'size'
            ? t('fileDrop.tooLarge', { name: file.name })
            : t('fileDrop.unsupported', { name: file.name }),
        );
      }
    },
    [onReject, t],
  );

  const dragProps = {
    onDragEnter: (event: DragEvent) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      setIsDragging(true);
    },
    onDragOver: (event: DragEvent) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    },
    onDragLeave: (event: DragEvent) => {
      if (disabled || !hasFiles(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setIsDragging(false);
    },
    onDrop: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.stopPropagation();
      depth.current = 0;
      setIsDragging(false);
      if (disabled) return;
      const { accepted, rejected } = filterFiles(Array.from(event.dataTransfer.files), {
        accept,
        maxBytes,
        multiple,
      });
      reportRejected(rejected);
      if (accepted.length > 0) onFiles(accepted);
    },
  };

  return { isDragging, dragProps };
}

export interface FileDropZoneProps
  extends UseFileDropOptions,
    Omit<HTMLAttributes<HTMLDivElement>, 'onDrop' | 'onDragEnter' | 'onDragOver' | 'onDragLeave'> {
  children: ReactNode;
  /** Text shown over the zone while dragging. */
  dropLabel?: string;
}

/** Wraps existing upload UI so files can also be dropped on it. Click-to-pick keeps working. */
export function FileDropZone({
  onFiles,
  accept,
  maxBytes,
  multiple,
  disabled,
  onReject,
  dropLabel,
  className,
  children,
  ...rest
}: FileDropZoneProps) {
  const { t } = useTranslation('screens');
  const { isDragging, dragProps } = useFileDrop({ onFiles, accept, maxBytes, multiple, disabled, onReject });
  return (
    <div {...rest} {...dragProps} className={cn('relative', className)} data-dragging={isDragging || undefined}>
      {children}
      {isDragging ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-primary bg-primary/10 text-sm font-medium text-primary backdrop-blur-[1px]"
        >
          <UploadCloud className="size-6" />
          {dropLabel ?? (multiple ? t('fileDrop.dropFiles') : t('fileDrop.dropFile'))}
        </div>
      ) : null}
    </div>
  );
}
