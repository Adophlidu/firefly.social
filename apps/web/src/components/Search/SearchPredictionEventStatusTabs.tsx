'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { Trans } from '@lingui/react/macro';
import type { HTMLProps, ReactNode } from 'react';

import {
    type SearchPredictionEventStatus,
    useSearchPredictionEventStatus,
} from '#/store/useSearchPredictionFilterStore.js';

export const SEARCH_PREDICTION_EVENT_STATUS_OPTIONS: Array<{
    value: SearchPredictionEventStatus;
    label: ReactNode;
}> = [
    {
        value: 'active',
        label: <Trans>Active</Trans>,
    },
    {
        value: 'resolved',
        label: <Trans>Resolved</Trans>,
    },
];

export function SearchPredictionEventStatusTabs({ className, ...props }: HTMLProps<HTMLDivElement>) {
    const [selectedStatus, setEventStatus] = useSearchPredictionEventStatus();

    return (
        <nav {...props} className={cn('no-scrollbar flex gap-x-2 overflow-x-auto px-4 pb-2 pt-3', className)}>
            {SEARCH_PREDICTION_EVENT_STATUS_OPTIONS.map((option) => {
                const selected = selectedStatus === option.value;

                return (
                    <ClickableButton
                        key={option.value}
                        className={cn(
                            'flex h-8 shrink-0 items-center justify-center rounded-md px-3 text-base leading-8 transition-colors',
                            selected
                                ? 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main'
                                : 'bg-thirdMain text-second hover:text-highlight',
                        )}
                        aria-pressed={selected}
                        onClick={(event) => {
                            if (selected) handleTabReselect(event);
                            else void setEventStatus(option.value);
                        }}
                    >
                        {option.label}
                    </ClickableButton>
                );
            })}
        </nav>
    );
}
