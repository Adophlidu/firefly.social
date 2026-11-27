'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import { CLIENT_CARD_SHELL, ClientCardError, ClientCardHeader, ClientCardHeaderSkeleton } from '#/ClientCard.js';
import { LocalPrice } from '#/LocalPrice.js';
import type { WalletCardData, WalletCardTarget, WalletConnectionPlatform } from '#/walletCardData.js';
import { fetchWalletCard } from '#/walletCardFetch.js';

export type { WalletCardData, WalletCardTarget } from '#/walletCardData.js';
export { parseWalletCardPayload } from '#/walletCardData.js';
export { fetchWalletCard } from '#/walletCardFetch.js';

export interface WalletCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: WalletCardTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: WalletCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

const PLATFORM_SOURCE: Record<WalletConnectionPlatform, SocialSource> = {
    twitter: Source.Twitter,
    farcaster: Source.Farcaster,
    lens: Source.Lens,
    bsky: Source.Bsky,
};

function Avatar({ src, name }: { src?: string; name: string }) {
    const resource = useResourceFallback([src]);
    if (!src || resource.failed) {
        return (
            <span className="bg-bg text-second flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold">
                {name.slice(0, 1).toUpperCase() || '?'}
            </span>
        );
    }
    return (
        // Wallet avatars come from Firefly / stamp, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt=""
            className="bg-secondary size-10 shrink-0 rounded-full border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

export const WalletCard = memo(function WalletCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: WalletCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: WalletCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    const { address, kind } = target;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchWalletCard({ address, kind }, controller.signal).then(
            (next) => {
                setState({ pending: false, data: next ?? undefined, error: !next });
            },
            (fetchError: unknown) => {
                if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return;
                setState({ pending: false, error: true });
            },
        );
        return () => {
            controller.abort();
        };
    }, [shouldFetch, reloadKey, address, kind]);

    const data = dataProp ?? state.data;
    const pending = pendingProp || (shouldFetch && state.pending);
    const error = errorProp || (shouldFetch && state.error);

    const shellClass = cn(CLIENT_CARD_SHELL, className);

    if (pending) {
        return (
            <CardSurface {...rest} pending className={shellClass}>
                <ClientCardHeaderSkeleton />
            </CardSurface>
        );
    }

    if (error || !data) {
        return (
            <CardSurface {...rest} className={shellClass}>
                <ClientCardError
                    message={<Trans>Failed to load this wallet</Trans>}
                    onRetry={shouldFetch ? () => setReloadKey((key) => key + 1) : undefined}
                />
            </CardSurface>
        );
    }

    return (
        <CardSurface {...rest} href={data.href} className={shellClass}>
            <ClientCardHeader
                media={<Avatar src={data.avatar} name={data.name} />}
                title={data.name}
                subtitle={data.address}
                monoSubtitle
                trailing={
                    data.netWorthUsd !== undefined ? (
                        <div className="flex shrink-0 flex-col items-end">
                            <span className="text-second text-xs leading-4">
                                <Trans>Net worth</Trans>
                            </span>
                            <span className="text-main text-sm font-medium tabular-nums leading-5">
                                <LocalPrice usd={data.netWorthUsd} compact digits={1} />
                            </span>
                        </div>
                    ) : null
                }
            />

            {data.connections.length ? (
                <div className="text-second mt-2 flex items-center gap-2">
                    <span className="text-xs leading-4">
                        <Trans>Linked</Trans>
                    </span>
                    {data.connections.map((platform) => (
                        <SocialSourceIcon key={platform} source={PLATFORM_SOURCE[platform]} size={14} />
                    ))}
                </div>
            ) : null}
        </CardSurface>
    );
});
