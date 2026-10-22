import { NetworkType, Source } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import type { ErrorPageProps } from '@dimensiondev/types';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isValidDomainEthereum } from '@dimensiondev/web3/utils/isValidDomain';
import { isZeroAddressEthereum } from '@dimensiondev/web3/utils/isZeroAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQueries, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useRouter } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import * as React from 'react';
import { Suspense, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import type { Address } from 'viem';

import { BaseNotFound } from '#/components/BaseNotFound.js';
import { ErrorBoundary } from '#/components/ErrorBoundary.js';
import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { ListInPage } from '#/components/ListInPage.js';
import { RecentRecipientsList } from '#/components/Send/RecentRecipientsList.js';
import { RecipientItem, type RecipientItemProps } from '#/components/SendTransactionModal/RecipientItem.js';
import { SelectWalletSheet } from '#/components/SendTransactionModal/SelectWalletSheet.js';
import {
    type FormValues,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { formatSearchIdentities } from '#/helpers/formatSearchIdentities.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { readClipboardText } from '#/helpers/readClipboardText.js';
import type { SelectWalletRow } from '#/helpers/send/buildSelectWalletRows.js';
import { hasChainWalletProfile } from '#/helpers/send/hasChainWallet.js';
import { isValidRecipientAddress } from '#/helpers/send/isValidRecipientAddress.js';
import { mergeWalletPickRecipient } from '#/helpers/send/mergeWalletPickRecipient.js';
import { summarizeRecipientPreflight } from '#/helpers/send/recipientRowVisibility.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { filterRecipientsByNetwork, useRecentRecipients } from '#/hooks/useRecentRecipients.js';
import { logger } from '#/lib/Logger.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/getAllPlatformProfileFromFirefly.js';
import { fireflyWorkerEndpoint } from '#/providers/firefly/worker.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

function SearchRecipientQueryErrorFallback({ reset }: ErrorPageProps) {
    return (
        <div className="flex w-full flex-1 flex-col items-center justify-center gap-3">
            <p className="text-sm text-secondary">
                <Trans>Failed to search. Please try again.</Trans>
            </p>
            <button className="rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-white" onClick={reset}>
                <Trans>Retry</Trans>
            </button>
        </div>
    );
}

function EnsLookupErrorFallback({ reset }: ErrorPageProps) {
    return (
        <div className="flex w-full flex-1 flex-col items-center justify-center gap-3">
            <p className="text-sm text-secondary">
                <Trans>ENS lookup failed. Please try again.</Trans>
            </p>
            <button className="rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-white" onClick={reset}>
                <Trans>Retry</Trans>
            </button>
        </div>
    );
}

/** The typed value itself was an address or ENS domain — the pick renders address-first (FW-8232). */
function isAddressLikeKeyword(keyword: string) {
    return isValidAddressEthereum(keyword) || isValidAddressSolana(keyword) || isValidDomainEthereum(keyword);
}

/**
 * Profileinfo preflight for a search row (FW-8235). Social matches carry no
 * address yet — the wallets the Select Wallet sheet would list come from
 * profileinfo — so a row stays out of the list until that lookup confirms a
 * wallet on the network. The search index alone cannot decide this: it keeps
 * Solana addresses profileinfo no longer returns. A failed lookup stays visible.
 */
function recipientWalletPreflightQuery(recipient: RecipientItemProps, networkType: NetworkType) {
    // Zero-address picks open the sheet; address-carrying picks resolve inline.
    const needsWalletLookup = isZeroAddressEthereum(recipient.address);
    return {
        queryKey: ['recipient-wallet-preflight', recipient.source, recipient.id, networkType] as const,
        enabled: needsWalletLookup,
        staleTime: 30_000,
        retry: 1,
        queryFn: async () => {
            const profiles = await getAllPlatformProfileFromFirefly(
                { source: recipient.source!, id: recipient.id! },
                false,
            );
            return hasChainWalletProfile(formatFireflyProfilesFromWalletProfiles(profiles), networkType);
        },
    };
}

export function SearchRecipientView() {
    const { search } = useLocation();
    const { control, setValue } = useFormContext<FormValues>();
    const token = useWatch({ control, name: 'token' });
    const router = useRouter();
    const { account } = useSendToken();
    const sendSearch = useSendStepSearch();
    const recents = useRecentRecipients(account ?? 'tokens');
    // Social matches carry no address yet; picking one opens the Select Wallet
    // sheet listing the user's wallets (Figma 2882:25697). The flag keeps an
    // address/ENS keyword address-first through the wallet merge (FW-8232).
    const [walletPicker, setWalletPicker] = useState<{ recipient: RecipientItemProps; addressPrimary: boolean } | null>(
        null,
    );
    if (!token) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }
    // RecentRecipientsList renders nothing when empty; fall back to the empty state.
    const networkRecents = filterRecipientsByNetwork(recents, token.networkType);
    const selectWallet = (row: SelectWalletRow) => {
        const picker = walletPicker;
        if (!picker) return;
        const social = picker.recipient;
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_RECIPIENT_SELECT, {
            chain_id: token.chainId,
            recipient_type: 'social_user',
            target_firefly_account_id: social.fireflyId ?? undefined,
            target_social_handle: social.handle ?? undefined,
            target_wallet_address: row.address,
            target_ens: row.ens ?? undefined,
        });
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_RECIPIENT_WALLET_CHANGE, {
            target_firefly_account_id: social.fireflyId ?? undefined,
            target_social_handle: social.handle ?? undefined,
            target_wallet_address: row.address,
        });
        setValue('recipient', mergeWalletPickRecipient(social, row, picker.addressPrimary));
        setValue('to', row.address, { shouldValidate: true });
        setWalletPicker(null);
        router.navigate({
            to: RoutePath.Amount,
            search: sendSearch,
            replace: true,
        });
    };
    return (
        <>
            <SearchRecipient
                networkType={token.networkType}
                initialKeyword={search.keyword}
                onClick={(recipient, keyword) => {
                    // A keyword that was itself an address or ENS keeps the pick
                    // address-first (FW-8232) — the resolved name moves below it.
                    const addressPrimary =
                        isAddressLikeKeyword(keyword) &&
                        Boolean(recipient.ens || recipient.username || recipient.handle);
                    if (isZeroAddressEthereum(recipient.address)) {
                        setWalletPicker({ recipient, addressPrimary });
                        return;
                    }
                    captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_RECIPIENT_SELECT, {
                        chain_id: token.chainId,
                        recipient_type: recipient.source ? 'social_user' : 'onchain_address',
                        target_firefly_account_id: recipient.fireflyId ?? undefined,
                        target_social_handle: recipient.handle ?? undefined,
                        target_wallet_address: recipient.address,
                        target_ens: recipient.ens ?? undefined,
                    });
                    setValue('recipient', addressPrimary ? { ...recipient, addressPrimary: true } : recipient);
                    setValue('to', recipient.address, {
                        shouldValidate: true,
                    });
                    router.navigate({
                        to: RoutePath.Amount,
                        search: sendSearch,
                        replace: true,
                    });
                }}
                renderRecent={
                    networkRecents.length ? (
                        <RecentRecipientsList
                            recipients={networkRecents}
                            onSelect={(recent) => {
                                setValue('to', recent.address, { shouldValidate: true });
                                setValue('recipient', undefined);
                                router.navigate({ to: RoutePath.Amount, search: sendSearch, replace: true });
                            }}
                        />
                    ) : undefined
                }
            />
            <SelectWalletSheet
                recipient={walletPicker?.recipient ?? null}
                networkType={token.networkType}
                open={!!walletPicker}
                onClose={() => setWalletPicker(null)}
                onSelect={selectWallet}
            />
        </>
    );
}

function SearchRecipient({
    onClick,
    networkType,
    initialKeyword = '',
    renderRecent,
}: {
    onClick: (recipient: RecipientItemProps, debouncedKeyword: string) => void;
    networkType: NetworkType;
    initialKeyword?: string;
    /** Shown instead of the empty state while no keyword is typed. */
    renderRecent?: React.ReactNode;
}) {
    const [keyword, setKeyword] = useState(initialKeyword);
    const debouncedKeyword = useDebouncedValue(keyword, 300);

    const isTyping = keyword !== debouncedKeyword;

    // A plain address of the token's network skips the identity pipeline
    // entirely (FW-8253): the address card renders at once, with no
    // searchIdentity call, no profileinfo preflights and no handle rows first.
    const isDirectAddress = isValidRecipientAddress(debouncedKeyword, networkType);

    // Always-visible paste affordance (FW-8185): fills the search and lets the
    // existing debounce drive resolution; denied reads surface a toast. The read
    // goes through the host inside the iframe — Chrome never prompts for an
    // iframe-initiated readText() (FW-8248). Only a failed read (`null`) toasts:
    // a successful read of an empty clipboard stays silent, like a no-op paste.
    const handlePaste = () => {
        void readClipboardText().then((text) => {
            if (text === null) {
                enqueueErrorMessage(<Trans>Failed to read clipboard.</Trans>);
                return;
            }
            const trimmed = text.trim();
            if (trimmed) setKeyword(trimmed);
        });
    };

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col">
            <div className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-ui-v2-surface-base px-2.5">
                <SearchIcon width={20} height={20} className="size-5 shrink-0 text-ui-v2-text-primary" aria-hidden />
                <input
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-medium font-medium text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
                    type="search"
                    autoComplete="off"
                    placeholder={
                        networkType === NetworkType.Solana
                            ? t`Address, or social handle`
                            : t`Address, domain, or social handle`
                    }
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                />
                <button
                    type="button"
                    className="shrink-0 cursor-pointer text-medium font-medium text-ui-v2-action-primary"
                    onClick={handlePaste}
                >
                    <Trans>Paste</Trans>
                </button>
            </div>

            <div className="mt-3 min-h-0 flex-1">
                {isTyping ? (
                    <div className="flex h-full flex-1 items-center justify-center">
                        <LoadingIcon />
                    </div>
                ) : debouncedKeyword ? (
                    isDirectAddress ? (
                        <DirectRecipientAddressCard address={debouncedKeyword} onClick={onClick} />
                    ) : (
                        <ErrorBoundary key={debouncedKeyword} fallback={SearchRecipientQueryErrorFallback}>
                            <Suspense
                                fallback={
                                    <div className="flex h-full flex-1 items-center justify-center">
                                        <LoadingIcon />
                                    </div>
                                }
                            >
                                <RecipientList keyword={debouncedKeyword} networkType={networkType} onClick={onClick} />
                            </Suspense>
                        </ErrorBoundary>
                    )
                ) : (
                    (renderRecent ?? <TabEmptyState />)
                )}
            </div>
        </div>
    );
}

/** The typed keyword itself was the address — offered as the pick, address-first (FW-8253). */
function DirectRecipientAddressCard({
    address,
    onClick,
}: {
    address: string;
    onClick: (recipient: RecipientItemProps, keyword: string) => void;
}) {
    const recipient: RecipientItemProps = {
        address: address as Address,
    };
    return (
        <div
            role="button"
            tabIndex={0}
            className="w-full cursor-pointer py-3 text-left"
            onClick={() => onClick(recipient, address)}
        >
            <RecipientItem {...recipient} explorerLink />
        </div>
    );
}

function RecipientList({
    keyword,
    networkType,
    onClick,
}: {
    keyword: string;
    networkType: NetworkType;
    onClick: (recipient: RecipientItemProps, keyword: string) => void;
}) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['search-recipient', keyword],
        staleTime: 30_000,
        retry: 2,
        queryFn: async ({ pageParam, signal }) => {
            const indicator = pageParam ? createIndicator(undefined, pageParam) : undefined;
            const searchResponse = await getFireflyEndpoint().searchIdentity(keyword, {
                size: 20,
                cursor: indicator?.id,
                signal,
            });
            return createPageable(
                formatSearchIdentities(searchResponse.list || [], networkType, keyword),
                indicator,
                searchResponse.cursor && searchResponse.list?.length
                    ? createNextIndicator(indicator, `${searchResponse.cursor}`)
                    : undefined,
            );
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select(data) {
            return compact(data.pages.flatMap((page) => page?.data));
        },
    });

    const recipients = queryResult.data ?? [];
    // The same profileinfo check the row used to do on its own. Hidden rows
    // must not count as results, or a page of people with no wallet on this
    // network stays blank: no ENS resolution and no "not found".
    const preflightQueries = useQueries({
        queries: recipients.map((recipient) => recipientWalletPreflightQuery(recipient, networkType)),
    });
    const { visibleIndexes, isPending: isPreflightPending } = summarizeRecipientPreflight(
        recipients.map((recipient, index) => ({
            needsWalletLookup: isZeroAddressEthereum(recipient.address),
            isPending: preflightQueries[index]?.isPending ?? false,
            isError: preflightQueries[index]?.isError ?? false,
            hasWallet: preflightQueries[index]?.data,
        })),
    );
    const visibleRecipients = visibleIndexes.flatMap((index) => {
        const recipient = recipients[index];
        return recipient ? [recipient] : [];
    });

    const renderRecipientItem = React.useCallback(
        (_: number, recipient: RecipientItemProps) => (
            <div
                role="button"
                tabIndex={0}
                className="w-full cursor-pointer py-3 text-left"
                onClick={() => onClick(recipient, keyword)}
            >
                <RecipientItem {...recipient} explorerLink showSources />
            </div>
        ),
        [keyword, onClick],
    );

    if (visibleRecipients.length === 0 && isPreflightPending) {
        return (
            <div className="flex w-full flex-1 items-center justify-center">
                <LoadingIcon />
            </div>
        );
    }

    // Handle ENS lookup when no visible results remain
    if (visibleRecipients.length === 0 && networkType === NetworkType.Ethereum && isValidDomainEthereum(keyword)) {
        return (
            <ErrorBoundary key={keyword} fallback={EnsLookupErrorFallback}>
                <Suspense
                    fallback={
                        <div className="flex w-full flex-1 items-center justify-center">
                            <LoadingIcon />
                        </div>
                    }
                >
                    <ENSLookupResult keyword={keyword} onClick={onClick} />
                </Suspense>
            </ErrorBoundary>
        );
    }

    // A plain-address keyword never reaches this list — SearchRecipient renders
    // the direct card instead (FW-8253) — so an empty page here is a genuine
    // "not found" for a handle or domain search.
    if (visibleRecipients.length === 0) {
        return (
            <BaseNotFound className="!border-0">
                <div className="mt-11 text-sm font-bold">
                    <Trans>The address could not be found.</Trans>
                </div>
            </BaseNotFound>
        );
    }

    return (
        <ListInPage<RecipientItemProps>
            queryResult={{ ...queryResult, data: visibleRecipients }}
            noResultsFallbackRequired={false}
            className="no-scrollbar mt-2"
            VirtualListProps={{
                useWindowScroll: false,
                style: { height: '100%' },
                computeItemKey: (index, item) => `${item.address}-${item.handle}-${index}`,
                itemContent: renderRecipientItem,
            }}
        />
    );
}

function ENSLookupResult({
    keyword,
    onClick,
}: {
    keyword: string;
    onClick: (recipient: RecipientItemProps, keyword: string) => void;
}) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['ens-lookup', keyword],
        staleTime: 60_000,
        retry: 2,
        queryFn: async ({ signal }) => {
            try {
                const address = await fireflyWorkerEndpoint.lookup(keyword, { signal });
                if (address) {
                    return createPageable<RecipientItemProps>(
                        [
                            {
                                address,
                                avatar: getStampAvatarByProfileId(Source.Wallet, keyword),
                                ens: keyword,
                            },
                        ],
                        createIndicator(),
                    );
                }
                return createPageable<RecipientItemProps>([], createIndicator());
            } catch (error) {
                logger.error('ENS lookup failed', { keyword, error });
                return createPageable<RecipientItemProps>([], createIndicator());
            }
        },
        initialPageParam: '',
        getNextPageParam: () => undefined,
        select(data) {
            return compact(data.pages.flatMap((page) => page?.data));
        },
    });

    const recipients = queryResult.data ?? [];

    const renderRecipientItem = React.useCallback(
        (_: number, recipient: RecipientItemProps) => (
            <div
                role="button"
                tabIndex={0}
                className="w-full cursor-pointer py-3 text-left"
                onClick={() => onClick(recipient, keyword)}
            >
                <RecipientItem {...recipient} explorerLink showSources />
            </div>
        ),
        [onClick, keyword],
    );

    if (recipients.length === 0) {
        return (
            <BaseNotFound className="!border-0">
                <div className="mt-11 text-sm font-bold">
                    <Trans>The address could not be found.</Trans>
                </div>
            </BaseNotFound>
        );
    }

    return (
        <ListInPage<RecipientItemProps>
            queryResult={queryResult}
            noResultsFallbackRequired={false}
            className="no-scrollbar mt-2"
            VirtualListProps={{
                useWindowScroll: false,
                style: { height: '100%' },
                computeItemKey: (index, item) => `${item.address}-${index}`,
                itemContent: renderRecipientItem,
            }}
        />
    );
}
