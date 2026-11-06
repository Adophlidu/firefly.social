'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, type ReactNode } from 'react';

import { ActionButton } from '#/ActionButton.js';

export interface ValuePropBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Replaces the default one-line value prop under the title. */
    message?: ReactNode;
    onConnect: () => void;
    /**
     * When set, viewports below `lg` lead with a "Get the app" CTA and "Connect to Firefly"
     * drops to secondary — there is no QR card to download from on a phone (#11603).
     */
    onGetApp?: () => void;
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
    onGetApp,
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
                    'bg-primaryBottom flex flex-col gap-2 px-4 pb-[max(1.25rem,_env(safe-area-inset-bottom))] lg:gap-4',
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
                {/* Mobile leads with the download CTA; from lg up the corner QR card takes that
                    role, so Connect stays the single primary button it has been. The Connect pair
                    differs only in variant, split by the same breakpoint. */}
                {onGetApp ? (
                    <ActionButton size="lg" className="flex-none lg:hidden" onClick={onGetApp}>
                        <Trans>Get the app</Trans>
                    </ActionButton>
                ) : null}
                <ActionButton size="lg" className={cn('flex-none', onGetApp && 'hidden lg:flex')} onClick={onConnect}>
                    <Trans>Connect to Firefly</Trans>
                </ActionButton>
                {onGetApp ? (
                    <ActionButton size="lg" variant="secondary" className="flex-none lg:hidden" onClick={onConnect}>
                        <Trans>Connect to Firefly</Trans>
                    </ActionButton>
                ) : null}
            </div>
        </div>
    );
});
