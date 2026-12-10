'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAllUsers } from '@/api/hooks/use-users';
import {
  useCreateKnowledgeDepartmentMutation,
  useKnowledgePublisherMutations,
} from '@/api/hooks/use-knowledge';
import type { KnowledgeDepartment } from '@/api/types/knowledge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getQueryErrorMessage } from '@/lib/api/query-error';

type KnowledgeDepartmentsPanelProps = {
  departments: KnowledgeDepartment[];
  canEdit: boolean;
};

function toCode(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9 _-]/g, '');
}

export function KnowledgeDepartmentsPanel({ departments, canEdit }: KnowledgeDepartmentsPanelProps) {
  const { t } = useTranslation('screens');
  const users = useAllUsers({ enabled: canEdit });
  const createDepartment = useCreateKnowledgeDepartmentMutation();
  const { add, remove } = useKnowledgePublisherMutations();
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [pendingUserByDepartment, setPendingUserByDepartment] = useState<Record<number, string>>({});

  const selectableUsers = useMemo(
    () =>
      (users.data ?? [])
        .filter((u): u is typeof u & { clerkUserId: string } => Boolean(u.clerkUserId))
        .sort((a, b) => `${a.name} ${a.surname}`.localeCompare(`${b.name} ${b.surname}`)),
    [users.data]
  );

  const onError = (error: unknown) => toast.error(getQueryErrorMessage(error));

  function handleCreate() {
    const code = newCode.trim() || toCode(newName);
    if (!newName.trim() || !code) return;
    createDepartment.mutate(
      { name: newName.trim(), code },
      {
        onSuccess: () => {
          toast.success(t('knowledge.settings.departments.created'));
          setNewName('');
          setNewCode('');
        },
        onError,
      }
    );
  }

  return (
    <div className="space-y-4">
      {!canEdit ? (
        <p className="text-sm text-muted-foreground">{t('knowledge.settings.departments.adminOnly')}</p>
      ) : (
        <Card className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="kc-dept-name">{t('knowledge.settings.departments.name')}</Label>
            <Input id="kc-dept-name" value={newName} maxLength={120} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kc-dept-code">{t('knowledge.settings.departments.code')}</Label>
            <Input
              id="kc-dept-code"
              value={newCode}
              placeholder={toCode(newName)}
              maxLength={60}
              onChange={(e) => setNewCode(toCode(e.target.value))}
            />
          </div>
          <Button type="button" onClick={handleCreate} disabled={createDepartment.isPending || !newName.trim()}>
            <Plus className="mr-2 size-4" aria-hidden />
            {t('knowledge.settings.departments.add')}
          </Button>
          <p className="text-xs text-muted-foreground sm:col-span-3">{t('knowledge.settings.departments.codeHint')}</p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {departments.map((department) => {
          const assigned = new Set(department.publishers.map((p) => p.clerkUserId));
          const pendingUser = pendingUserByDepartment[department.uid];
          return (
            <Card key={department.uid} className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-medium">{department.name}</h3>
                  <p className="text-xs text-muted-foreground">{department.code}</p>
                </div>
                {!department.isActive ? <Badge variant="outline">{t('knowledge.settings.departments.inactive')}</Badge> : null}
              </div>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t('knowledge.settings.departments.publishers')}
                </p>
                {department.publishers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('knowledge.settings.departments.noPublishers')}</p>
                ) : (
                  <ul className="space-y-1">
                    {department.publishers.map((publisher) => (
                      <li key={publisher.uid} className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          {publisher.name}
                          {publisher.email ? <span className="ml-2 text-xs text-muted-foreground">{publisher.email}</span> : null}
                        </span>
                        {canEdit ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-label={`${t('knowledge.settings.departments.remove')} ${publisher.name}`}
                            disabled={remove.isPending}
                            onClick={() =>
                              remove.mutate({ departmentUid: department.uid, publisherUid: publisher.uid }, { onError })
                            }
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {canEdit ? (
                <div className="flex gap-2">
                  <Select
                    value={pendingUser}
                    onValueChange={(value) =>
                      setPendingUserByDepartment((prev) => ({ ...prev, [department.uid]: value }))
                    }
                  >
                    <SelectTrigger className="flex-1" aria-label={t('knowledge.settings.departments.selectUser')}>
                      <SelectValue placeholder={t('knowledge.settings.departments.selectUser')} />
                    </SelectTrigger>
                    <SelectContent>
                      {selectableUsers
                        .filter((u) => !assigned.has(u.clerkUserId))
                        .map((u) => (
                          <SelectItem key={u.clerkUserId} value={u.clerkUserId}>
                            {`${u.name} ${u.surname}`.trim()}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!pendingUser || add.isPending}
                    onClick={() =>
                      pendingUser &&
                      add.mutate(
                        { departmentUid: department.uid, clerkUserId: pendingUser },
                        {
                          onSuccess: () =>
                            setPendingUserByDepartment((prev) => {
                              const next = { ...prev };
                              delete next[department.uid];
                              return next;
                            }),
                          onError,
                        }
                      )
                    }
                  >
                    <UserPlus className="mr-2 size-4" aria-hidden />
                    {t('knowledge.settings.departments.addPublisher')}
                  </Button>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
