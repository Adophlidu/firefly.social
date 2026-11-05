'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, type ReactNode } from 'react';

import { ActionButton } from '#/ActionButton.js';

export interface ValuePropBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Replaces the default one-line value prop under the title. */
    message?: ReactNode;
    onConnect: () => void;
    /** Slides the banner in from the bottom when true and back out when false. Defaults to true. */
    visible?: boolean;
}

/**
 * Signed-out profile dock: a tall fade dissolves the feed into the page color, then the title and
 * value prop stacked over a single full-width "Connect to Firefly" button. `visible` animates it in
 * and out; while hidden it is inert, so it can't be focused or clicked.
 */
export const ValuePropBanner = memo(function ValuePropBanner({
    message,
    onConnect,
    visible = true,
    className,
    ...rest
}: ValuePropBannerProps) {
    return (
        <div
            {...rest}
            inert={!visible}
            aria-hidden={!visible || undefined}
            className={cn(
                'flex flex-col transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none',
                visible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0',
                className,
            )}
        >
            <div aria-hidden className="from-primaryBottom via-primaryBottom/80 h-24 bg-gradient-to-t to-transparent" />
            <div
                className={cn(
                    'bg-primaryBottom flex flex-col gap-4 px-4 pb-[max(1.25rem,_env(safe-area-inset-bottom))]',
                    visible ? 'pointer-events-auto' : 'pointer-events-none',
                )}
            >
                <div className="flex flex-col gap-1 text-center">
                    <p className="text-main text-balance text-xl font-extrabold leading-7 tracking-tight md:text-2xl md:leading-8">
                        <Trans>Everything app for Web3 natives</Trans>
                    </p>
                    <p className="text-second text-sm leading-5">
                        {message ?? (
                            <Trans>
                                Explore what&apos;s happening onchain. Connect, collaborate, and grow influence.
                            </Trans>
                        )}
                    </p>
                </div>
                <ActionButton size="lg" className="flex-none" onClick={onConnect}>
                    <Trans>Connect to Firefly</Trans>
                </ActionButton>
            </div>
        </div>
    );
});
