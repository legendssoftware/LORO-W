'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import type { LeaveRecord } from '@/api/types/leave';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2Icon } from '@/lib/icons';
import { cn } from '@/lib/utils';

type LeaveOwnerGroup = {
  ownerKey: string;
  owner: LeaveRecord['owner'];
  requests: LeaveRecord[];
};

function personName(owner: LeaveRecord['owner'], unknownLabel: string): string {
  if (!owner) return unknownLabel;
  return [owner.name, owner.surname].filter(Boolean).join(' ').trim() || unknownLabel;
}

function ownerKey(row: LeaveRecord): string {
  if (row.owner?.uid != null) return `uid:${row.owner.uid}`;
  if (row.owner?.clerkUserId) return `clerk:${row.owner.clerkUserId}`;
  return '__unknown__';
}

function requestTime(row: LeaveRecord): number {
  const stamp = row.createdAt ?? row.startDate;
  const time = new Date(stamp).getTime();
  return Number.isFinite(time) ? time : 0;
}

/** Group leave rows by person, largest groups first, newest request first inside a group. */
export function groupLeaveByOwner(rows: LeaveRecord[]): LeaveOwnerGroup[] {
  const map = new Map<string, LeaveRecord[]>();
  for (const row of rows) {
    const key = ownerKey(row);
    const list = map.get(key) ?? [];
    list.push(row);
    map.set(key, list);
  }
  const grouped: LeaveOwnerGroup[] = [];
  map.forEach((requests, key) => {
    grouped.push({
      ownerKey: key,
      owner: requests[0]?.owner,
      requests: [...requests].sort((a, b) => requestTime(b) - requestTime(a)),
    });
  });
  grouped.sort((a, b) => b.requests.length - a.requests.length);
  return grouped;
}

function OwnerAvatar({ owner, name }: { owner: LeaveRecord['owner']; name: string }) {
  const imgSrc = owner?.photoURL ?? owner?.avatar ?? undefined;
  return (
    <Avatar className="h-8 w-8 shrink-0">
      <AvatarImage src={imgSrc ?? undefined} alt={name} />
      <AvatarFallback className="text-xs">
        {name !== '' ? name.slice(0, 2).toUpperCase() : '-'}
      </AvatarFallback>
    </Avatar>
  );
}

export function LeaveTable({
  rows,
  isLoading,
  emptyMessage,
  onSelect,
}: {
  rows: LeaveRecord[];
  isLoading?: boolean;
  emptyMessage: string;
  onSelect: (row: LeaveRecord) => void;
}) {
  const { t } = useTranslation('screens');
  const [expandedOwnerKey, setExpandedOwnerKey] = useState<string | null>(null);
  const groupedByOwner = useMemo(() => groupLeaveByOwner(rows), [rows]);
  const unknownLabel = t('leave.unknown');

  const leaveTypeLabel = (value: string) => t(`leave.types.${value}`, { defaultValue: value });
  const leaveStatusLabel = (value: string) => t(`leave.statuses.${value}`, { defaultValue: value });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2Icon className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (rows.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto bg-card p-1.5">
      <div className="flex flex-col gap-1.5">
        {groupedByOwner.map((group) => {
          const isExpanded = expandedOwnerKey === group.ownerKey;
          const contentId = `leave-${group.ownerKey}`;
          const name =
            group.ownerKey === '__unknown__'
              ? unknownLabel
              : personName(group.owner, unknownLabel);
          return (
            <div
              key={group.ownerKey}
              className={cn(
                'overflow-hidden rounded-lg border border-border bg-card/50',
                isExpanded && 'ring-1 ring-green-200'
              )}
            >
              <Collapsible
                open={isExpanded}
                onOpenChange={(open) => setExpandedOwnerKey(open ? group.ownerKey : null)}
              >
                <CollapsibleTrigger asChild className="w-full" aria-expanded={isExpanded} aria-controls={contentId}>
                  <div
                    className={cn(
                      'flex cursor-pointer items-center gap-4 rounded-none border-0 px-2.5 py-2 text-left transition-colors hover:bg-muted/50 sm:px-3',
                      isExpanded && 'bg-muted/30'
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-start gap-2 whitespace-normal">
                      {group.ownerKey === '__unknown__' ? (
                        <span className="font-medium text-muted-foreground">{unknownLabel}</span>
                      ) : (
                        <>
                          <OwnerAvatar owner={group.owner} name={name} />
                          <span className="truncate font-medium text-foreground">{name}</span>
                        </>
                      )}
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {group.requests.length === 1
                        ? t('leave.requestCountOne', { count: group.requests.length })
                        : t('leave.requestCount', { count: group.requests.length })}
                    </span>
                    <ChevronRight
                      className={cn(
                        'size-5 shrink-0 text-muted-foreground transition-transform',
                        isExpanded && 'rotate-90'
                      )}
                      aria-hidden
                    />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent id={contentId} className="overflow-hidden">
                  <div className="overflow-x-auto border-t border-border bg-muted/20">
                    <Table className="min-w-max border-separate border-spacing-y-1">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="whitespace-nowrap py-2">{t('leave.type')}</TableHead>
                          <TableHead className="whitespace-nowrap py-2">{t('leave.dates')}</TableHead>
                          <TableHead className="whitespace-nowrap py-2">{t('leave.status')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.requests.map((row) => (
                          <TableRow
                            key={row.uid}
                            className="cursor-pointer border-b-0 bg-transparent transition-colors hover:bg-muted/50"
                            onClick={() => onSelect(row)}
                          >
                            <TableCell className="min-w-0 whitespace-normal py-2 align-top text-sm">
                              {leaveTypeLabel(row.leaveType)}
                            </TableCell>
                            <TableCell className="min-w-0 whitespace-normal py-2 align-top text-sm">
                              {String(row.startDate).slice(0, 10)} – {String(row.endDate).slice(0, 10)}
                            </TableCell>
                            <TableCell className="min-w-0 whitespace-normal py-2 align-top text-sm">
                              {leaveStatusLabel(row.status)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          );
        })}
      </div>
    </div>
  );
}
