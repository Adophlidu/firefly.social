import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { CardsCardImage } from '#/components/Cards/CardsCardImage.js';
import {
    CARDS_HISTORY_BUY_BACK_TAG_CLASS_NAME,
    CARDS_HISTORY_DEPOSIT_TAG_CLASS_NAME,
    CARDS_HISTORY_GACHA_TAG_CLASS_NAME,
    CARDS_HISTORY_GACHA_TAG_GRADIENT,
    CARDS_HISTORY_PULL_TAG_CLASS_NAME,
    CARDS_HISTORY_WITHDRAW_TAG_CLASS_NAME,
} from '#/components/Cards/cardsStyles.js';
import ArrowUpRightIcon from '#/components/Cards/icons/arrow-up-right.svg';
import BuyBackIcon from '#/components/Cards/icons/buy-back.svg';
import GachaIcon from '#/components/Cards/icons/gacha.svg';
import PullIcon from '#/components/Cards/icons/pull.svg';
import type { CardsHistoryRowData as Row } from '#/components/Cards/toCardsHistoryRow.js';

function HistoryTag({ kind }: { kind: Row['kind'] }) {
    const base = 'inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-semibold leading-[15px]';
    switch (kind) {
        case 'pull':
            return (
                <span className={cn(base, CARDS_HISTORY_PULL_TAG_CLASS_NAME)}>
                    <PullIcon width={12} height={12} aria-hidden />
                    <Trans>Pull</Trans>
                </span>
            );
        case 'gacha':
            return (
                <span
                    className={cn(base, CARDS_HISTORY_GACHA_TAG_CLASS_NAME)}
                    style={{ backgroundImage: CARDS_HISTORY_GACHA_TAG_GRADIENT }}
                >
                    <GachaIcon width={12} height={12} aria-hidden />
                    <Trans>Gacha</Trans>
                </span>
            );
        case 'buyback':
            return (
                <span className={cn(base, CARDS_HISTORY_BUY_BACK_TAG_CLASS_NAME)}>
                    <BuyBackIcon width={12} height={12} aria-hidden />
                    <Trans>Buy Back</Trans>
                </span>
            );
        case 'deposit':
            return (
                <span className={cn(base, CARDS_HISTORY_DEPOSIT_TAG_CLASS_NAME)}>
                    <ArrowDownIcon width={12} height={12} aria-hidden />
                    <Trans>Deposit</Trans>
                </span>
            );
        case 'withdraw':
            return (
                <span className={cn(base, CARDS_HISTORY_WITHDRAW_TAG_CLASS_NAME)}>
                    <ArrowUpIcon width={12} height={12} aria-hidden />
                    <Trans>Withdraw</Trans>
                </span>
            );
    }
}

function RowTime({ time, locale }: { time: number | null; locale: string }) {
    if (!time) return null;
    return (
        <time
            dateTime={new Date(time).toISOString()}
            className="whitespace-nowrap text-xs font-medium leading-4 text-ui-v2-text-primary"
        >
            {formatRelativeTime(time, { locale })}
        </time>
    );
}

function RowAmount({ amount, txUrl }: { amount: Row['amount']; txUrl: string | null }) {
    return (
        <div className="flex shrink-0 items-center gap-3 text-xs font-medium leading-4">
            {amount ? (
                <span
                    className={cn('font-mono', amount.sign > 0 ? 'text-ui-v2-text-success' : 'text-ui-v2-text-primary')}
                >
                    {amount.text}
                </span>
            ) : null}
            {txUrl ? (
                <a
                    href={txUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t`View transaction`}
                    className="flex size-4 items-center justify-center text-ui-v2-text-tertiary hover:text-ui-v2-text-primary"
                >
                    <ArrowUpRightIcon width={16} height={16} aria-hidden />
                </a>
            ) : null}
        </div>
    );
}

/** Where the cash of a Deposit / Withdraw row came from or went: the Tokens account or an address. */
function FundingCounterparty({ kind, funding }: { kind: Row['kind']; funding: NonNullable<Row['funding']> }) {
    const address = funding.counterparty ? formatAddress(funding.counterparty, 4) : null;
    const party =
        kind === 'deposit' ? (
            address ? (
                <Trans>From {address}</Trans>
            ) : (
                <Trans>From Tokens Account</Trans>
            )
        ) : address ? (
            <Trans>To {address}</Trans>
        ) : (
            <Trans>To Tokens Account</Trans>
        );
    return (
        <p className="truncate text-xs font-medium leading-4 text-ui-v2-text-tertiary">
            {party}
            {funding.targetChainName ? ` · ${funding.targetChainName}` : null}
        </p>
    );
}

/**
 * A Deposit / Withdraw row (no Figma yet): the direction icon instead of a card, the tag and the
 * relative time, the counterparty, and the signed amount with the ↗ to the transaction.
 */
function FundingRow({ row, txUrl, locale }: Props) {
    const Icon = row.kind === 'deposit' ? ArrowDownIcon : ArrowUpIcon;
    return (
        <article className="flex w-full items-center gap-3 rounded-2xl bg-ui-v2-surface-base p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ui-v2-surface-elevated text-ui-v2-text-primary">
                <Icon width={20} height={20} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                    <HistoryTag kind={row.kind} />
                    <RowTime time={row.time} locale={locale} />
                </div>
                <div className="flex items-center justify-between gap-3">
                    {row.funding ? <FundingCounterparty kind={row.kind} funding={row.funding} /> : <span />}
                    <RowAmount amount={row.amount} txUrl={txUrl} />
                </div>
            </div>
        </article>
    );
}

interface Props {
    row: Row;
    /** The explorer page of the row's transaction; no ↗ without one. */
    txUrl: string | null;
    locale: string;
}

/**
 * A Cards History row (Figma 1236:35701): the card on the left; the type tag and the relative
 * time, the card name, and a bottom line with the pack and `-$X` (Gacha) or `+$X` (Buy Back) and
 * the ↗ to the transaction. Deposit / Withdraw rows render the compact `FundingRow`.
 */
export const CardsHistoryRow = memo(function CardsHistoryRow({ row, txUrl, locale }: Props) {
    if (row.kind === 'deposit' || row.kind === 'withdraw')
        return <FundingRow row={row} txUrl={txUrl} locale={locale} />;
    const cardName = row.cardName ?? (row.kind === 'gacha' ? null : t`Unknown card`);

    return (
        <article className="flex h-[154px] w-full overflow-hidden rounded-2xl">
            <CardsCardImage src={row.imageUrl} alt={cardName ?? ''} className="h-full w-[85px] rounded-l-[10px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-r-2xl bg-ui-v2-surface-base p-2">
                <div className="flex items-center justify-between gap-2">
                    <HistoryTag kind={row.kind} />
                    <RowTime time={row.time} locale={locale} />
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-1 font-medium">
                    {row.seriesName ? (
                        <>
                            {/* Figma 1236:35701: the series in grey over the name, as in the collection cell. */}
                            <p className="line-clamp-2 break-words text-xs leading-4 text-ui-v2-text-tertiary">
                                {row.seriesName}
                            </p>
                            {cardName ? (
                                <p className="line-clamp-2 break-words text-[10px] leading-3 text-ui-v2-text-primary">
                                    {cardName}
                                </p>
                            ) : null}
                        </>
                    ) : cardName ? (
                        <p className="line-clamp-2 break-words text-xs leading-4 text-ui-v2-text-tertiary">
                            {cardName}
                        </p>
                    ) : null}
                </div>
                <div className="flex items-center justify-between gap-3 text-xs font-medium leading-4">
                    <span className="min-w-0 truncate text-ui-v2-text-primary">{row.packName}</span>
                    <RowAmount amount={row.amount} txUrl={txUrl} />
                </div>
            </div>
        </article>
    );
});
