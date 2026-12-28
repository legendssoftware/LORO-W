'use client';

import { memo } from 'react';
import { ShieldAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AssistantChatResponse, AssistantTable } from '@/api/types/assistant';
import { AssistantMarkdown } from './assistant-markdown';
import { AssistantChart } from './assistant-chart';
import { AssistantAnswerActions } from './assistant-answer-actions';

function formatCell(value: string | number): string {
  return typeof value === 'number' ? value.toLocaleString('en-ZA', { maximumFractionDigits: 2 }) : value;
}

function AnswerTable({ table }: { table: AssistantTable }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">{table.title}</p>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {table.columns.map((column) => (
                <TableHead key={column} className="h-8 text-xs">
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {table.columns.map((column, cellIndex) => (
                  <TableCell
                    key={column}
                    className={typeof row[cellIndex] === 'number' ? 'py-1.5 text-right text-xs tabular-nums' : 'py-1.5 text-xs'}
                  >
                    {formatCell(row[cellIndex] ?? '')}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/** One assistant reply: refusal callout when refused, or markdown, chart, tables and delivery actions. */
export const AssistantAnswer = memo(function AssistantAnswer({ answer }: { answer: AssistantChatResponse }) {
  const { t } = useTranslation('common');

  if (answer.refused) {
    return (
      <div
        role="status"
        className="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3"
      >
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
          <ShieldAlertIcon className="size-4 shrink-0" aria-hidden />
          <span className="text-xs font-semibold uppercase tracking-wide">{t('assistant.refusedNotice')}</span>
        </div>
        <p className="text-sm font-semibold">{answer.title}</p>
        <AssistantMarkdown markdown={answer.markdown} />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <p className="text-sm font-semibold">{answer.title}</p>
      <AssistantMarkdown markdown={answer.markdown} />
      {answer.chart && answer.chart.points.length > 0 ? <AssistantChart chart={answer.chart} /> : null}
      {answer.tables.map((table, index) => (
        <AnswerTable key={table.title + '-' + index} table={table} />
      ))}
      <AssistantAnswerActions reportDraftId={answer.reportDraftId} />
    </div>
  );
});
