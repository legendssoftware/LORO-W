'use client';

import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  useCreateEnrollmentJobMutation,
  useEnrollmentJobsQuery,
  useViewPeopleQuery,
} from '@/api/hooks/use-view-cameras';
import { EnrollmentJobsModal } from './enrollment-jobs-modal';

export function EnrolledPeoplePanel({
  viewBranchId,
}: {
  viewBranchId: string | null;
}) {
  const { t } = useTranslation('screens');
  const peopleQuery = useViewPeopleQuery(viewBranchId);
  const jobsQuery = useEnrollmentJobsQuery(viewBranchId);
  const enroll = useCreateEnrollmentJobMutation(viewBranchId);
  const [jobsOpen, setJobsOpen] = React.useState(false);

  const people = peopleQuery.data?.people ?? [];
  const jobs = jobsQuery.data ?? [];

  if (!viewBranchId) {
    return (
      <div className="space-y-2 rounded-lg border border-border p-4">
        <h2 className="font-medium text-sm">
          {t('pages.cameras.people.title')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('pages.cameras.people.noBranch')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-medium text-sm">
            {t('pages.cameras.people.title')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('pages.cameras.people.description')}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setJobsOpen(true)}
        >
          {t('pages.cameras.people.manageJobs')}
        </Button>
      </div>

      <ul className="space-y-1 text-sm">
        {people.length === 0 ? (
          <li className="text-muted-foreground text-xs">
            {t('pages.cameras.people.none')}
          </li>
        ) : (
          people.map((person) => (
            <li
              key={person.id}
              className="flex items-center justify-between gap-2"
            >
              <span className="min-w-0 truncate">{person.subject}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {t('pages.cameras.people.faces', { count: person.faceCount })}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={enroll.isPending}
                onClick={() =>
                  enroll.mutate({ action: 'delete', subject: person.subject })
                }
              >
                {t('pages.cameras.people.remove')}
              </Button>
            </li>
          ))
        )}
      </ul>

      {jobs.length > 0 ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              {t('pages.cameras.people.recentJobs')}
            </p>
            <button
              type="button"
              className="text-xs text-violet-600 hover:underline dark:text-violet-400"
              onClick={() => setJobsOpen(true)}
            >
              {t('pages.cameras.people.viewAll')}
            </button>
          </div>
          {jobs.slice(0, 8).map((job) => (
            <p key={job.id} className="text-xs text-muted-foreground">
              {t(`pages.cameras.jobs.action.${job.action}`, {
                defaultValue: job.action,
              })}{' '}
              · {job.subject} ·{' '}
              {t(`pages.cameras.jobs.status.${job.status}`, {
                defaultValue: job.status,
              })}
            </p>
          ))}
        </div>
      ) : null}

      <EnrollmentJobsModal
        open={jobsOpen}
        onOpenChange={setJobsOpen}
        initialViewBranchId={viewBranchId}
      />
    </div>
  );
}
