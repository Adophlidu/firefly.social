'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { CheckCircleIcon, EllipsisHorizontalCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import type { TodoItemStatus, TodoItemView } from '#/lib/parseTodoResult.js';

interface TodoToolResultProps {
    items: readonly TodoItemView[];
}

function PendingIcon() {
    return <span className="block size-[11px] rounded-full border border-current" />;
}

function statusIcon(status: TodoItemStatus): ReactNode {
    if (status === 'completed') return <CheckCircleIcon width={14} height={14} />;
    if (status === 'in_progress') return <EllipsisHorizontalCircleIcon width={14} height={14} />;
    if (status === 'cancelled') return <XCircleIcon width={14} height={14} />;
    return <PendingIcon />;
}

/**
 * Checklist for a `todo` tool call. Completed / cancelled steps are struck
 * through; pending and in-progress stay live so the remaining work is obvious.
 */
export const TodoToolResult = memo(function TodoToolResult({ items }: TodoToolResultProps) {
    const { t } = useLingui();

    return (
        <ul className="ml-[21px] mt-1 flex flex-col gap-1">
            {items.map((item, index) => {
                const done = item.status === 'completed' || item.status === 'cancelled';
                const label =
                    item.status === 'completed'
                        ? t`Completed`
                        : item.status === 'in_progress'
                          ? t`In progress`
                          : item.status === 'cancelled'
                            ? t`Cancelled`
                            : t`Pending`;
                return (
                    <li key={`${item.status}:${index}`} className="flex items-start gap-1.5">
                        <span
                            className="mt-0.5 flex size-3.5 shrink-0 items-center justify-center text-second"
                            aria-label={label}
                        >
                            {statusIcon(item.status)}
                        </span>
                        <span
                            className={classNames(
                                'min-w-0 whitespace-pre-wrap break-words text-xs leading-5 text-second',
                                done ? 'line-through' : undefined,
                            )}
                        >
                            {item.content}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
});
