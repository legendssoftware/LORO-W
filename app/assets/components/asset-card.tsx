'use client';

import type { AssetRecord } from '@/api/types/asset';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { PersonAvatar } from '@/components/person-avatar';
import { ListThumbnail } from '@/components/standard-list';
import { assetCategoryIcon, assetCategoryLabel, assetOwnerLabel, assetTitle } from '../lib/asset-display';

export function AssetCardSkeleton() {
  const isMobile = useIsMobile();
  return (
    <Card
      className={cn(
        'rounded-lg border border-border bg-background',
        isMobile ? 'min-h-[140px]' : 'min-h-[180px]'
      )}
    >
      <CardContent className={cn('flex flex-col gap-3', isMobile ? 'p-3' : 'p-4')}>
        <Skeleton className="h-4 w-3/4 rounded-md" />
        <Skeleton className="h-3 w-1/2 rounded-md" />
        <Skeleton className="h-3 w-2/3 rounded-md" />
        <Skeleton className="mt-2 h-6 w-24 rounded-md" />
      </CardContent>
    </Card>
  );
}

/** Compact list-view row: category thumbnail, title, serial, and owner avatar. */
export function AssetListRow({
  asset,
  showOwner,
  onClick,
}: {
  asset: AssetRecord;
  showOwner?: boolean;
  onClick?: () => void;
}) {
  const ownerName = assetOwnerLabel(asset);
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full min-w-0 items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
    >
      <ListThumbnail alt={assetTitle(asset)} icon={assetCategoryIcon(asset.category)} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{assetTitle(asset)}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {assetCategoryLabel(asset.category)}
          {asset.serialNumber ? ` · ${asset.serialNumber}` : ''}
        </span>
      </span>
      {showOwner ? (
        <PersonAvatar
          name={ownerName}
          photoURL={asset.owner?.photoURL}
          avatar={asset.owner?.avatar}
          className="size-7 shrink-0"
        />
      ) : null}
    </button>
  );
}

export function AssetCard({
  asset,
  showOwner,
  onClick,
}: {
  asset: AssetRecord;
  showOwner?: boolean;
  onClick?: () => void;
}) {
  const isMobile = useIsMobile();
  const CategoryIcon = assetCategoryIcon(asset.category);
  const ownerName = assetOwnerLabel(asset);
  return (
    <Card
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        'rounded-lg border border-border bg-background transition-shadow',
        onClick &&
          'cursor-pointer hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isMobile ? 'min-h-[140px]' : 'min-h-[180px]'
      )}
    >
      <CardContent
        className={cn(
          'flex h-full flex-col justify-between gap-3',
          isMobile ? 'p-3' : 'p-4'
        )}
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-start gap-2">
            <CategoryIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p className="truncate font-medium leading-tight text-foreground">{assetTitle(asset)}</p>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {asset.brand} {asset.modelNumber}
          </p>
          <p className="truncate text-xs text-muted-foreground">Serial {asset.serialNumber}</p>
          {showOwner ? (
            <div className="flex min-w-0 items-center gap-2">
              <PersonAvatar
                name={ownerName}
                photoURL={asset.owner?.photoURL}
                avatar={asset.owner?.avatar}
                className="size-5"
              />
              <p className="truncate text-xs text-muted-foreground">{ownerName}</p>
            </div>
          ) : null}
        </div>
        <Badge variant="secondary" className="w-fit">
          {assetCategoryLabel(asset.category)}
        </Badge>
      </CardContent>
    </Card>
  );
}
