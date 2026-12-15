'use client';

import { Button } from '@/components/ui/button';
import {
  useCreateEnrollmentJobMutation,
  useEnrollmentJobsQuery,
  useViewPeopleQuery,
} from '@/api/hooks/use-view-cameras';

export function EnrolledPeoplePanel({
  viewBranchId,
}: {
  viewBranchId: string | null;
}) {
  const peopleQuery = useViewPeopleQuery(viewBranchId);
  const jobsQuery = useEnrollmentJobsQuery(viewBranchId);
  const enroll = useCreateEnrollmentJobMutation(viewBranchId);

  const people = peopleQuery.data?.people ?? [];
  const jobs = jobsQuery.data ?? [];

  if (!viewBranchId) {
    return (
      <div className="space-y-2 rounded-lg border border-border p-4">
        <h2 className="font-medium text-sm">Enrolled people</h2>
        <p className="text-xs text-muted-foreground">
          This camera has no VieW branch mapped yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <h2 className="font-medium text-sm">Enrolled people</h2>
        <p className="text-xs text-muted-foreground">
          Faces applied by the branch edge agent on local CompreFace. Use Enroll
          People to queue a new subject.
        </p>
      </div>

      <ul className="space-y-1 text-sm">
        {people.length === 0 ? (
          <li className="text-muted-foreground text-xs">No enrolled people yet.</li>
        ) : (
          people.map((person) => (
            <li
              key={person.id}
              className="flex items-center justify-between gap-2"
            >
              <span className="min-w-0 truncate">{person.subject}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {person.faceCount} faces
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={enroll.isPending}
                onClick={() =>
                  enroll.mutate({ action: 'delete', subject: person.subject })
                }
              >
                Remove
              </Button>
            </li>
          ))
        )}
      </ul>

      {jobs.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Recent jobs</p>
          {jobs.slice(0, 8).map((job) => (
            <p key={job.id} className="text-xs text-muted-foreground">
              {job.action} · {job.subject} · {job.status}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
