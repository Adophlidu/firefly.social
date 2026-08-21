'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import type { StreamFailure } from '#/lib/turnActivity.js';

interface TurnFailureNoticeProps {
    failure: StreamFailure;
}

export const TurnFailureNotice = memo(function TurnFailureNotice({ failure }: TurnFailureNoticeProps) {
    const title =
        failure.kind === 'interrupted' ? (
            <Trans>The reply was interrupted.</Trans>
        ) : (
            <Trans>Something went wrong.</Trans>
        );
    const detail =
        failure.kind === 'interrupted' ? (
            <Trans>The connection closed before the agent finished.</Trans>
        ) : (
            failure.detail
        );

    return (
        <div className="flex flex-col gap-1 py-2" role="alert">
            <div className="flex h-6 items-center gap-1.5">
                <span className="block size-2.5 shrink-0 rounded-full bg-danger" aria-hidden />
                <span className="text-sm text-danger">{title}</span>
            </div>
            {detail ? (
                <p className="ml-[21px] whitespace-pre-wrap break-words text-xs leading-5 text-second [overflow-wrap:anywhere]">
                    {detail}
                </p>
            ) : null}
        </div>
    );
});
