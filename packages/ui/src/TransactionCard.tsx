'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import type { TransactionCardData, TransactionCardTarget, TransactionCardToken } from '#/transactionCardData.js';
import { fetchTransactionCard } from '#/transactionCardFetch.js';

export type { TransactionCardData, TransactionCardTarget } from '#/transactionCardData.js';
export { parseTransactionCardPayload } from '#/transactionCardData.js';
export { fetchTransactionCard } from '#/transactionCardFetch.js';

export interface TransactionCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: TransactionCardTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: TransactionCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

function TokenLeg({ token }: { token: TransactionCardToken }) {
    const resource = useResourceFallback([token.logo]);
    return (
        <span className="flex min-w-0 items-center gap-1.5">
            {token.logo && !resource.failed ? (
                // Token logos come from CoinGecko / Firefly, not the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={resource.src}
                    alt=""
                    className="bg-secondary size-5 shrink-0 rounded-full border object-cover"
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : (
                <span className="bg-bg text-second flex size-5 shrink-0 items-center justify-center rounded-full border text-[9px] font-semibold">
                    {token.symbol.slice(0, 1)}
                </span>
            )}
            <span className="text-main truncate text-sm leading-5">
                <span className="font-semibold tabular-nums">{token.amount}</span> {token.symbol}
            </span>
        </span>
    );
}

export const TransactionCard = memo(function TransactionCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: TransactionCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: TransactionCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    const { chainId, hash } = target;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchTransactionCard({ chainId, hash }, controller.signal).then(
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
    }, [shouldFetch, reloadKey, chainId, hash]);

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
                <span className="bg-bg block h-5 w-3/4 rounded" />
                <span className="bg-bg mt-2 block h-3 w-1/3 rounded" />
            </div>
        );
    }

    if (error || !data) {
        return (
            <div {...rest} className={shellClass}>
                <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
                    <Trans>Couldn’t load this transaction</Trans>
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

    const timeLabel = data.timestamp ? dayjs(data.timestamp).format('MMM D, YYYY') : undefined;
    const metaParts = [data.dexName, timeLabel].filter(Boolean);

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            <div className="flex items-center gap-2">
                <TokenLeg token={data.fromToken} />
                <span className="text-second shrink-0 text-sm">→</span>
                <TokenLeg token={data.toToken} />
            </div>
            <div className="text-second mt-2 flex items-center gap-1.5 text-xs leading-4">
                {metaParts.length ? <span className="truncate">{metaParts.join(' · ')}</span> : null}
                {data.status === 'failed' ? (
                    <span className="text-fail font-medium">
                        <Trans>Failed</Trans>
                    </span>
                ) : data.status === 'pending' ? (
                    <span className="font-medium">
                        <Trans>Pending</Trans>
                    </span>
                ) : null}
            </div>
        </a>
    );
});
