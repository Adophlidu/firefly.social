'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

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

    const shellClass = classNames(
        'border-line bg-lightBg my-4 block w-full min-w-0 overflow-hidden rounded-2xl border p-3',
        className,
    );

    if (pending) {
        return (
            <div {...rest} className={classNames(shellClass, 'animate-pulse')}>
                <div className="flex items-center gap-2">
                    <span className="bg-bg size-10 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="bg-bg h-4 w-2/5 rounded" />
                        <span className="bg-bg h-3 w-1/3 rounded" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div {...rest} className={shellClass}>
                <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
                    <Trans>Couldn’t load this wallet</Trans>
                    {shouldFetch ? (
                        <ClickableButton
                            className="text-main border-line rounded-lg border px-3 py-1 text-sm font-bold"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            <Trans>Retry</Trans>
                        </ClickableButton>
                    ) : null}
                </div>
            </div>
        );
    }

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            <div className="flex items-center gap-2">
                <Avatar src={data.avatar} name={data.name} />
                <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-main truncate text-sm font-bold leading-5">{data.name}</span>
                    <span className="text-second truncate font-mono text-xs leading-4">{data.address}</span>
                </div>
                {data.netWorthUsd !== undefined ? (
                    <div className="flex shrink-0 flex-col items-end">
                        <span className="text-second text-xs leading-4">
                            <Trans>Net worth</Trans>
                        </span>
                        <span className="text-main text-sm font-medium tabular-nums leading-5">
                            {formatMarketCap(data.netWorthUsd, 1, '$')}
                        </span>
                    </div>
                ) : null}
            </div>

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
        </a>
    );
});
