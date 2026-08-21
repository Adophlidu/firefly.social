'use client';

import { XCircleIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import type { StreamFailure } from '#/lib/turnActivity.js';

interface TurnFailureNoticeProps {
    failure: StreamFailure;
}

export const TurnFailureNotice = memo(function TurnFailureNotice({ failure }: TurnFailureNoticeProps) {
    const interrupted = failure.kind === 'interrupted';
    const title = interrupted ? <Trans>The reply was interrupted.</Trans> : <Trans>Something went wrong.</Trans>;
    const detail = interrupted ? <Trans>The connection closed before the agent finished.</Trans> : failure.detail;

    return (
        <div className="flex flex-col gap-1 py-2" role="alert">
            <div className="flex h-6 items-center gap-1.5">
                <span className="relative flex size-3.5 shrink-0 items-center justify-center text-second" aria-hidden>
                    <XCircleIcon width={16} height={16} className="absolute" />
                </span>
                <span className="text-xs text-second">{title}</span>
            </div>
            {detail ? (
                <p className="ml-[21px] whitespace-pre-wrap break-words text-xs leading-5 text-second [overflow-wrap:anywhere]">
                    {detail}
                </p>
            ) : null}
        </div>
    );
});
