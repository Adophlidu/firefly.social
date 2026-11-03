'use client';

import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { MODEL_CALL_FAILED, type StreamFailure } from '#/turnActivity.js';

interface TurnFailureNoticeProps {
    failure: StreamFailure;
}

const detailClassName = 'text-second whitespace-pre-wrap break-words text-xs leading-5 [overflow-wrap:anywhere]';

export const TurnFailureNotice = memo(function TurnFailureNotice({ failure }: TurnFailureNoticeProps) {
    const interrupted = failure.kind === 'interrupted';
    // A model call failure carries the provider's raw error (a schema dump, say): tuck it away.
    const modelFailed = failure.kind === 'error' && failure.code === MODEL_CALL_FAILED;
    const title = interrupted ? (
        <Trans>The reply was interrupted.</Trans>
    ) : modelFailed ? (
        <Trans>The model couldn't finish this reply. Please try again.</Trans>
    ) : (
        <Trans>Something went wrong.</Trans>
    );

    return (
        <div className="flex flex-col gap-1 py-2" role="alert">
            <div className="flex h-6 items-center gap-1.5">
                <span className="text-second relative flex size-3.5 shrink-0 items-center justify-center" aria-hidden>
                    <CloseCircleIcon width={16} height={16} className="absolute" />
                </span>
                <span className="text-second text-xs">{title}</span>
            </div>
            {interrupted ? (
                <p className={cn('ml-[21px]', detailClassName)}>
                    <Trans>The connection closed before the agent finished.</Trans>
                </p>
            ) : modelFailed ? (
                <details className="ml-[21px]">
                    <summary className="text-second cursor-pointer select-none text-xs leading-5">
                        <Trans>Show details</Trans>
                    </summary>
                    <p className={cn('mt-1 max-h-40 overflow-y-auto', detailClassName)}>{failure.detail}</p>
                </details>
            ) : failure.detail ? (
                <p className={cn('ml-[21px]', detailClassName)}>{failure.detail}</p>
            ) : null}
        </div>
    );
});
