'use client';

import { useRouter } from '@bprogress/next';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ReadonlyURLSearchParams, usePathname, useSearchParams } from 'next/navigation.js';
import { type HTMLProps, memo, type ReactNode, useMemo, useState, useTransition } from 'react';

import { resolveFilterTabClassName } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/categories/resolveFilterTabClassName.js';
import TokenPageLoading from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/loading.js';
import { TokenHolderRow } from '#/components/TokenProfile/Holders/TokenHolderRow.js';
import { Link } from '#/esm/Link.js';
import { formatTopHoldingPercentage } from '#/helpers/formatHolderMetrics.js';
import { useTokenDetailProfileClickCapture } from '#/hooks/useTokenDetailProfileClickCapture.js';
import { useTokenHolders } from '#/hooks/useTokenHolders.js';
import { captureTokenDetailHoldersClickEvent } from '#/providers/telemetry/captureTokenDetailEvent.js';
import type {
    EvmHoldersDistribution,
    SolHoldersDistribution,
    TokenHoldersResponse,
} from '#/providers/types/TokenHolder.js';

interface HolderRange {
    /** `?holders=` sub-tab value. */
    value: '1-10' | '11-30' | '31-50' | '11-20' | '21-40';
    from: number;
    to: number;
    label: ReactNode;
}

function getEvmRanges(): HolderRange[] {
    return [
        { value: '1-10', from: 1, to: 10, label: <Trans>Top 10</Trans> },
        { value: '11-30', from: 11, to: 30, label: <Trans>Top 11-30</Trans> },
        { value: '31-50', from: 31, to: 50, label: <Trans>Top 31-50</Trans> },
    ];
}

function getSolRanges(): HolderRange[] {
    return [
        { value: '1-10', from: 1, to: 10, label: <Trans>Top 10</Trans> },
        { value: '11-20', from: 11, to: 20, label: <Trans>Top 11-20</Trans> },
        { value: '21-40', from: 21, to: 40, label: <Trans>Top 21-40</Trans> },
    ];
}

/** Sub-tab value → distribution field on the holders response. */
const DISTRIBUTION_FIELDS = {
    '1-10': 'top_10',
    '11-30': '11_30',
    '31-50': '31_50',
    '11-20': '11_20',
    '21-40': '21_40',
} as const;

function readDistribution(data: TokenHoldersResponse, isSolana: boolean, field: string): string | undefined {
    if (isSolana) {
        return data.sol_holders_distribution?.[field as keyof SolHoldersDistribution];
    }
    return data.evm_holders_distribution?.[field as keyof EvmHoldersDistribution];
}

function resolveTab(pathname: string, params: ReadonlyURLSearchParams, holders: string) {
    const newParams = new URLSearchParams(params);
    newParams.set('holders', holders);
    return `${pathname}?${newParams.toString()}`;
}

interface Props extends HTMLProps<HTMLDivElement> {
    chainId: number;
    address: string;
}

export const Holders = memo<Props>(function Holders({ chainId, address, ...props }) {
    const { data, isPending, isError, refetch } = useTokenHolders({ chainId, address });
    const isSolana = chainId === solanaMainnetChain.id;
    const ranges = useMemo(() => (isSolana ? getSolRanges() : getEvmRanges()), [isSolana]);

    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const [isPendingTab, startTransition] = useTransition();
    const [pendingTab, setPendingTab] = useState<HolderRange['value']>();
    const paramTab = params.get('holders') as HolderRange['value'] | null;
    const current = paramTab && ranges.some((x) => x.value === paramTab) ? paramTab : undefined;
    const active = (isPendingTab && pendingTab) || current || ranges[0].value;
    const activeRange = ranges.find((x) => x.value === active) ?? ranges[0];

    const { onClickCapture } = useTokenDetailProfileClickCapture();

    const summary = useMemo(() => {
        if (!data) return null;
        const percentage = readDistribution(data, isSolana, DISTRIBUTION_FIELDS[activeRange.value]);
        if (!percentage) return null;
        const bucket = activeRange.value === '1-10' ? '10' : activeRange.value;
        const numeric = Number(percentage);
        return {
            label: t`Top ${bucket} holders' share of supply`,
            value: formatTopHoldingPercentage(percentage),
            // bar fill, clamped so a malformed percentage can't overflow the track
            fill: Number.isFinite(numeric) ? Math.min(100, Math.max(numeric, 0)) : 0,
        };
    }, [activeRange, data, isSolana]);

    const rows = useMemo(() => {
        if (!data) return [];
        return data.list.filter((x) => x.rank >= activeRange.from && x.rank <= activeRange.to);
    }, [activeRange, data]);

    return (
        <div {...props} onClickCapture={onClickCapture} className={cn('flex grow flex-col gap-2', props.className)}>
            <div className="flex shrink-0 gap-2">
                {ranges.map((x) => {
                    const selected = x.value === active;
                    return (
                        <Link
                            key={x.value}
                            className={resolveFilterTabClassName(selected)}
                            href={resolveTab(pathname, params, x.value)}
                            onClick={(e) => {
                                e.preventDefault();
                                captureTokenDetailHoldersClickEvent();
                                setPendingTab(x.value);
                                startTransition(() => {
                                    router.replace(resolveTab(pathname, params, x.value), { showProgress: false });
                                });
                            }}
                            aria-current={selected ? 'page' : undefined}
                        >
                            {x.label}
                        </Link>
                    );
                })}
            </div>
            {isPending ? (
                <TokenPageLoading />
            ) : isError ? (
                <div className="flex grow flex-col items-center justify-center gap-2 p-8 text-sm text-second">
                    <Trans>Failed to load holders</Trans>
                    <ClickableButton className="font-bold text-highlight" onClick={() => refetch()}>
                        <Trans>Retry</Trans>
                    </ClickableButton>
                </div>
            ) : (
                <>
                    {summary ? (
                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-baseline justify-between gap-2 text-small leading-[17px]">
                                <span className="text-second">{summary.label}</span>
                                <span className="font-bold text-lightMain">{summary.value}</span>
                            </div>
                            <div className="h-[5px] w-full overflow-hidden rounded-md bg-lightBg">
                                <div
                                    className="h-full rounded-l-md bg-lightMain"
                                    style={{ width: `${summary.fill}%` }}
                                />
                            </div>
                        </div>
                    ) : null}
                    {rows.length ? (
                        rows.map((item) => <TokenHolderRow key={`${item.rank}-${item.address}`} item={item} />)
                    ) : (
                        <div className="flex grow items-center justify-center p-8 text-sm text-second">
                            <Trans>No holders</Trans>
                        </div>
                    )}
                </>
            )}
        </div>
    );
});
