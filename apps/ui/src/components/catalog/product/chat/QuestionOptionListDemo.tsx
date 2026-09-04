'use client';

import { QuestionOptionList } from '@dimensiondev/ui/QuestionOptionList';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useState } from 'react';

const VENUE_OPTIONS = [
    { id: 'okx', label: 'OKX' },
    { id: 'uniswap', label: 'Uniswap' },
    { id: 'other', label: 'Somewhere else' },
] as const;

const APPROVE_OPTIONS = [
    { id: 'approve', label: 'Approve' },
    { id: 'deny', label: 'Deny', style: 'danger' },
] as const;

type ListMode = 'ask' | 'approve';

export const QuestionOptionListDemo = memo(function QuestionOptionListDemo() {
    const [mode, setMode] = useState<ListMode>('ask');
    const [selectedId, setSelectedId] = useState<string | undefined>();
    const options = mode === 'ask' ? VENUE_OPTIONS : APPROVE_OPTIONS;
    const selected = options.find((option) => option.id === selectedId);

    return (
        <div className="flex w-full max-w-md flex-col gap-3">
            <div className="flex gap-2">
                <button
                    type="button"
                    className={classNames(
                        'rounded-lg border px-3 py-1.5 text-sm',
                        mode === 'ask' ? 'border-main text-main' : 'border-secondaryLine text-second',
                    )}
                    onClick={() => {
                        setMode('ask');
                        setSelectedId(undefined);
                    }}
                >
                    Ask
                </button>
                <button
                    type="button"
                    className={classNames(
                        'rounded-lg border px-3 py-1.5 text-sm',
                        mode === 'approve' ? 'border-main text-main' : 'border-secondaryLine text-second',
                    )}
                    onClick={() => {
                        setMode('approve');
                        setSelectedId(undefined);
                    }}
                >
                    Approve / Deny
                </button>
            </div>
            <QuestionOptionList
                requestId={mode === 'ask' ? 'catalog-ask-venue' : 'catalog-ask-approve'}
                options={options}
                onSelect={setSelectedId}
            />
            <p className="text-sm text-second">
                {selected ? `Selected: ${selected.label}` : 'No option selected yet.'}
            </p>
        </div>
    );
});
