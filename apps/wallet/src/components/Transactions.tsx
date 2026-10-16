import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { groupAndSortByDate } from '@dimensiondev/utils/groupAndSortByDate';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Fragment, type KeyboardEvent } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { ListInPage } from '#/components/ListInPage.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import {
    buildTransactionPresentation,
    TransactionCategoryLabel,
    type TransactionPresentation,
} from '#/components/TransactionPresentation.js';
import { formatDate } from '#/helpers/formatDate.js';
import { useLocale } from '#/helpers/getCookies.js';
import { type TransactionHistoryItem, TransactionState } from '#/providers/types/Firefly.js';
import { getTransactionHistory } from '#/queries/firefly/getTransactionHistory.js';

interface Props {
    chains: number[];
    address?: string;
    onSelectTransaction?: (item: TransactionHistoryItem) => void;
    /** Optional client-side visibility filter (activity settings, FW-8181). */
    filter?: (items: TransactionHistoryItem[]) => TransactionHistoryItem[];
}

export function TransactionHistory({ chains, address, onSelectTransaction, filter }: Props) {
    const locale = useLocale();
    const queryResult = useSuspenseInfiniteQuery({
        ...getTransactionHistory(chains, address),
        select(data) {
            const items = data.pages.flatMap((x) => x.list);
            const visible = filter ? filter(items) : items;
            return groupAndSortByDate(visible, (x) => formatDate(dayjs.unix(Number(x.timestamp)), 'date', locale));
        },
    });

    return (
        <ListInPage
            queryResult={queryResult}
            VirtualListProps={{
                computeItemKey: (index, item) => `${item.hash}-${index}`,
                itemContent: (index, item) => getTransactionHistoryItem(index, item, onSelectTransaction),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20 !pt-14',
            }}
        />
    );
}

function getTransactionHistoryItem(
    index: number,
    item: TransactionHistoryItem & {
        date?: string;
    },
    onSelectTransaction?: (item: TransactionHistoryItem) => void,
) {
    return (
        <Fragment key={index}>
            {item.date ? (
                <div className="px-4 pb-1 pt-3 text-sm font-medium leading-5 text-ui-v2-text-tertiary">{item.date}</div>
            ) : null}
            <TransactionHistoryItem item={item} onSelectTransaction={onSelectTransaction} />
        </Fragment>
    );
}

function TransactionHistoryItem({
    item,
    onSelectTransaction,
}: {
    item: TransactionHistoryItem;
    onSelectTransaction?: (item: TransactionHistoryItem) => void;
}) {
    const presentation = buildTransactionPresentation(item);
    const openTransaction = () => {
        if (onSelectTransaction) {
            onSelectTransaction(item);
            return;
        }
        if (presentation.explorerUrl) {
            window.open(presentation.explorerUrl, '_blank', 'noopener,noreferrer');
        }
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openTransaction();
    };

    const content = (
        <>
            <TransactionHistoryTokenItem presentation={presentation} />
            <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                    <div
                        className={classNames('text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary', {
                            'text-fail': item.tx_status === TransactionState.Failed,
                        })}
                    >
                        <TransactionCategoryLabel category={item.category} state={item.tx_status} />
                    </div>
                    <TransactionHistorySubTitle presentation={presentation} />
                </div>
                <ItemEnd presentation={presentation} />
            </div>
        </>
    );

    return (
        <div
            role="button"
            tabIndex={0}
            className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 outline-none hover:bg-ui-v2-surface-base focus-visible:ring-2 focus-visible:ring-lightMain"
            onClick={openTransaction}
            onKeyDown={handleKeyDown}
        >
            {content}
        </div>
    );
}

function ItemEnd({ presentation }: { presentation: TransactionPresentation }) {
    const { assetEffect } = presentation;
    if (!assetEffect) return null;

    return (
        <div className="flex shrink-0 flex-col items-end">
            {assetEffect.amounts.map((amount) => (
                <div
                    key={amount.id}
                    className={classNames(
                        'flex items-baseline justify-end gap-1 whitespace-nowrap text-right',
                        amount.prefix === '+' ? 'text-ui-v2-text-success' : 'text-ui-v2-text-primary',
                        amount.compact ? 'text-xs font-normal' : null,
                    )}
                    title={amount.title}
                >
                    {amount.compact ? (
                        <>
                            {amount.prefix}
                            {amount.text}
                            {amount.symbol ? <> {amount.symbol}</> : null}
                        </>
                    ) : (
                        <>
                            <span className="font-mono text-[15px] font-semibold leading-[22px]">
                                {amount.prefix}
                                {amount.text}
                            </span>
                            {amount.symbol ? (
                                <span className="text-sm font-semibold leading-5">{amount.symbol}</span>
                            ) : null}
                        </>
                    )}
                </div>
            ))}
        </div>
    );
}

function TransactionHistoryTokenItem({ presentation }: { presentation: TransactionPresentation }) {
    const { chainId, icon, isSolana, networkType } = presentation;

    if (icon.type === 'pair') {
        return (
            <div className="relative size-8">
                <TokenIcon
                    icon={icon.sentToken.token.logo}
                    networkType={networkType}
                    chainId={chainId}
                    className="!absolute left-0 top-0 rounded-full bg-white"
                    size={24}
                    disableBadge
                    symbol={icon.sentToken.token.symbol}
                    name={icon.sentToken.token.name}
                />
                <TokenIcon
                    icon={icon.receivedToken.token.logo}
                    networkType={networkType}
                    chainId={chainId}
                    size={24}
                    className="!absolute left-2.5 top-2 rounded-full bg-white"
                    disableBadge
                    symbol={icon.receivedToken.token.symbol}
                    name={icon.receivedToken.token.name}
                />
                <div className="absolute -right-2 bottom-0 z-1 w-[14px] rounded-full bg-white p-px">
                    <ChainIcon size={12} networkType={networkType} chainId={chainId} />
                </div>
            </div>
        );
    }

    if (icon.type === 'document') {
        return (
            <span className="relative" style={{ width: 30, height: 30 }}>
                <span className="flex size-[30px] items-center justify-center rounded-full bg-main text-primaryBottom">
                    <DocumentTextIcon width={16} height={16} />
                </span>
                {!isSolana && chainId ? (
                    <span className="absolute -bottom-px right-[-6px] overflow-hidden rounded-full bg-white p-px">
                        <ChainIcon size={12} networkType={networkType} chainId={chainId} />
                    </span>
                ) : null}
            </span>
        );
    }

    return (
        <TokenIcon
            icon={icon.icon}
            networkType={networkType}
            chainId={chainId}
            disableBadge={icon.disableBadge}
            size={40}
            badgeSize={16}
            roundedSquareBadge
            className="shrink-0"
            badgeClassName="ui-v2-token-badge !border-ui-v2-border-inverse"
            symbol={icon.symbol}
            name={icon.name}
        />
    );
}

function formatSubtitleAddress(address: string | undefined) {
    return address ? formatAddress(address, 4) : '--';
}

const SUBTITLE_CLASS = 'text-sm font-medium leading-5 text-ui-v2-text-tertiary';

function TransactionHistorySubTitle({ presentation }: { presentation: TransactionPresentation }) {
    const subtitle = presentation.listSubtitle;
    if (!subtitle) return null;

    if (subtitle.type === 'plain-address') {
        return (
            <div className={SUBTITLE_CLASS}>
                <div className="font-mono lowercase">{formatSubtitleAddress(subtitle.address)}</div>
            </div>
        );
    }

    if (subtitle.type === 'on-project') {
        return (
            <div className={SUBTITLE_CLASS}>
                {subtitle.projectName ? (
                    <Trans>on {subtitle.projectName}</Trans>
                ) : (
                    <span className="font-mono lowercase">{formatSubtitleAddress(subtitle.fallbackAddress)}</span>
                )}
            </div>
        );
    }

    if (subtitle.type === 'via-project') {
        return (
            <div className={SUBTITLE_CLASS}>
                {subtitle.projectName ? (
                    <Trans>via {subtitle.projectName}</Trans>
                ) : (
                    <span className="font-mono lowercase">{formatSubtitleAddress(subtitle.fallbackAddress)}</span>
                )}
            </div>
        );
    }

    if (subtitle.type === 'with-address') {
        return (
            <div className={SUBTITLE_CLASS}>
                <Trans>
                    With <span className="font-mono lowercase">{subtitle.text ?? '--'}</span>
                </Trans>
            </div>
        );
    }

    if (subtitle.type === 'to-address') {
        return (
            <div className={SUBTITLE_CLASS}>
                <Trans>
                    To <span className="font-mono lowercase">{subtitle.text ?? '--'}</span>
                </Trans>
            </div>
        );
    }

    return (
        <div className={SUBTITLE_CLASS}>
            <Trans>
                From <span className="font-mono lowercase">{subtitle.text ?? '--'}</span>
            </Trans>
        </div>
    );
}
