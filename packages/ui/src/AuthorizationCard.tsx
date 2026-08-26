'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { authorizationOutcomeCopy } from '#/authorizationOutcome.js';
import type { ChatAuthorizationPart } from '#/chatToolTypes.js';

interface AuthorizationCardProps {
    part: ChatAuthorizationPart;
}

function statusDotClass(part: ChatAuthorizationPart): string {
    if (part.state !== 'completed') return 'bg-warn';
    if (part.outcome === 'authorized') return 'bg-success';
    if (!part.outcome) return 'bg-warn';
    return 'bg-danger';
}

export const AuthorizationCard = memo(function AuthorizationCard({ part }: AuthorizationCardProps) {
    const challenge = part.authorization;
    const instructions = challenge?.instructions;
    const showInstructions = Boolean(instructions && instructions !== part.description);

    if (part.state === 'completed') {
        const failed = part.outcome === 'declined' || part.outcome === 'failed' || part.outcome === 'timed-out';
        return (
            <div className="flex flex-col gap-1.5">
                <div className="flex h-6 items-center gap-1.5">
                    <span
                        className={classNames('block size-2.5 shrink-0 rounded-full', statusDotClass(part))}
                        aria-hidden
                    />
                    <span className="text-second text-xs">{part.displayName}</span>
                </div>
                <p className={classNames('ml-[21px] text-xs', failed ? 'text-danger' : 'text-second')}>
                    {authorizationOutcomeCopy(part.displayName, part.outcome)}
                </p>
                {part.reason ? <p className="text-second ml-[21px] text-xs">{part.reason}</p> : null}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex h-6 items-center gap-1.5">
                <span className="bg-warn block size-2.5 shrink-0 rounded-full" aria-hidden />
                <span className="text-second text-xs">{part.displayName}</span>
            </div>
            {part.description ? <p className="text-second ml-[21px] text-xs">{part.description}</p> : null}
            {showInstructions ? <p className="text-second ml-[21px] text-xs">{instructions}</p> : null}
            {challenge?.userCode ? (
                <code className="bg-lightBg text-main ml-[21px] w-fit rounded-md px-2 py-1 font-mono text-xs">
                    {challenge.userCode}
                </code>
            ) : null}
            {challenge?.url ? (
                <a
                    href={challenge.url}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-main text-primaryBottom ml-[21px] inline-block w-fit rounded-full px-4 py-1.5 text-sm font-bold"
                >
                    <Trans>Continue</Trans>
                </a>
            ) : null}
        </div>
    );
});
