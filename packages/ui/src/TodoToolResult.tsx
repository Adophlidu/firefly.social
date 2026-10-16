'use client';

import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { MoreCircleIcon } from '@dimensiondev/icons/MoreCircleIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import type { TodoItemStatus, TodoItemView } from '#/parseTodoResult.js';

interface TodoToolResultProps {
    items: readonly TodoItemView[];
}

function PendingIcon() {
    return <span className="block size-3.5 rounded-full border border-current" />;
}

function statusIcon(status: TodoItemStatus): ReactNode {
    if (status === 'completed') return <CheckCircleIcon className="size-4" />;
    if (status === 'in_progress') return <MoreCircleIcon className="size-4" />;
    if (status === 'cancelled') return <CloseCircleIcon className="size-4" />;
    return <PendingIcon />;
}

/**
 * Checklist for a `todo` tool call. Completed / cancelled steps are struck
 * through; pending and in-progress stay live so the remaining work is obvious.
 */
export const TodoToolResult = memo(function TodoToolResult({ items }: TodoToolResultProps) {
    const { t } = useLingui();

    return (
        <ul className="mt-1 flex flex-col gap-1">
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
                            className="text-second flex h-5 w-4 shrink-0 items-center justify-center"
                            aria-label={label}
                        >
                            {statusIcon(item.status)}
                        </span>
                        <span
                            className={classNames(
                                'text-second min-w-0 whitespace-pre-wrap break-words text-xs leading-5',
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
