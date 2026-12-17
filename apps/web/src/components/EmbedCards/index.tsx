'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { Source } from '@dimensiondev/enums';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { Indicator } from '@dimensiondev/ui/Indicator';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { useQueries } from '@tanstack/react-query';
import { sortBy, uniqBy } from 'lodash-es';
import { type HTMLProps, memo, useMemo, useState } from 'react';

import { AddressCard } from '#/components/EmbedCards/AddressCard.js';
import { DomainCard } from '#/components/EmbedCards/DomainCard.js';
import { extractEmbedResources, isAvailableAddress } from '#/components/EmbedCards/helpers.js';
import { TokenCard } from '#/components/EmbedCards/TokenCard.js';
import { resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import { useEnsAddresses } from '#/hooks/useEnsAddress.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import { searchToken } from '#/providers/firefly/worker/searchToken.js';
import type { DetectedAddress } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface EmbedEntry {
    type: 'address' | 'domain' | 'token';
    value: string;
    /** The smart-tag chain — set for `token` entries only. */
    chainId?: number;
    /** Resolved wallet address — set for `domain` entries only. */
    resolvedAddress?: string;
}

interface EmbedCardsInnerProps extends HTMLProps<HTMLDivElement> {
    embeds: EmbedEntry[];
    hasPendingDomains?: boolean;
}

interface QueryStatusLike {
    isPending: boolean;
    failureCount: number;
    fetchStatus: string;
}

// Wait only on a query's first attempt while online so a transient failure retrying with backoff
// does not stall sibling embeds in the same post.
function isAwaitingInitialAttempt(query: QueryStatusLike) {
    return query.isPending && query.failureCount === 0 && query.fetchStatus !== 'paused';
}

function combineDetectedAddresses(results: Array<QueryStatusLike & { data?: DetectedAddress }>) {
    return results.map((query) => ({
        detected: query.data,
        isAwaiting: isAwaitingInitialAttempt(query),
    }));
}

function combineAvailability(results: Array<QueryStatusLike & { data?: unknown }>) {
    return results.map((query) => ({
        hasData: !!query.data,
        isAwaiting: isAwaitingInitialAttempt(query),
    }));
}

function getEntryKey(entry: EmbedEntry) {
    return `${entry.type}:${entry.value}`;
}

const EmbedCardsInner = memo<EmbedCardsInnerProps>(function EmbedCardsInner({
    embeds,
    hasPendingDomains = false,
    ...rest
}) {
    const [activeIndex, setActiveIndex] = useState(0);

    const addresses = embeds.filter((x) => x.type === 'address');
    const addressResults = useQueries({
        queries: addresses.map(({ value: address }) => ({
            queryKey: ['detect-address', address.toLowerCase()],
            queryFn: () => fireflyWalletProvider.detectAddress(address),
            select: (data: Awaited<ReturnType<typeof fireflyWalletProvider.detectAddress>>) =>
                data?.list.find(isAvailableAddress),
        })),
        combine: combineDetectedAddresses,
    });

    const tokens = embeds.filter((x) => x.type === 'token');
    const tokenResults = useQueries({
        queries: tokens.map(({ value: address, chainId }) => ({
            // Same key as useTokenInfo({ address, chain_id }) — shares its cache.
            queryKey: ['token', { address, chain_id: chainId }],
            queryFn: () => searchToken({ address, chain_id: chainId }),
        })),
        combine: combineAvailability,
    });

    // Mirror TokenCard (useTokenInfo) and WalletCard (useWalletRelatedProfiles) with identical
    // query keys so the wrapper and indicator row only mount once each card can actually render.
    const detectedTokens = addresses.flatMap((entry, index) => {
        const detected = addressResults[index]?.detected;
        if (detected?.address_type !== 'contract') return [];
        return [{ address: entry.value, coingeckoId: detected.contract_info?.attributes?.coingecko_coin_id }];
    });
    const detectedTokenResults = useQueries({
        queries: detectedTokens.map(({ address, coingeckoId }) => ({
            queryKey: ['token', { coingecko_id: coingeckoId, address }],
            queryFn: () => searchToken({ coingecko_id: coingeckoId, address }),
        })),
        combine: combineAvailability,
    });

    const walletAddresses = uniqBy(
        [
            ...addresses.flatMap((entry, index) => {
                const detected = addressResults[index]?.detected;
                return detected && (detected.address_type === 'eoa' || detected.address_type === 'soa')
                    ? [entry.value]
                    : [];
            }),
            ...embeds.flatMap((entry) =>
                entry.type === 'domain' && entry.resolvedAddress ? [entry.resolvedAddress] : [],
            ),
        ],
        (address) => address.toLowerCase(),
    );
    const walletProfileResults = useQueries({
        queries: walletAddresses.map((address) => ({
            queryKey: ['wallet-related-profiles', address.toLowerCase()],
            queryFn: () => getAllPlatformProfileByIdentity({ id: address, source: Source.Wallet }, false),
            select: (list: Awaited<ReturnType<typeof getAllPlatformProfileByIdentity>>) =>
                list.some(
                    (x) =>
                        x.identity.source === Source.Wallet && isSameAddress(x.identity.id, address) && !!x.__origin__,
                ),
        })),
        combine: combineAvailability,
    });

    const isPending =
        hasPendingDomains ||
        addressResults.some((x) => x.isAwaiting) ||
        tokenResults.some((x) => x.isAwaiting) ||
        detectedTokenResults.some((x) => x.isAwaiting) ||
        walletProfileResults.some((x) => x.isAwaiting);
    if (isPending) return null;

    const detectedTokenReady = new Map(
        detectedTokens.map((item, index) => [item.address.toLowerCase(), !!detectedTokenResults[index]?.hasData]),
    );
    const walletProfileReady = new Map(
        walletAddresses.map((address, index) => [address.toLowerCase(), !!walletProfileResults[index]?.hasData]),
    );

    const availableEmbeds = embeds.filter((x) => {
        switch (x.type) {
            case 'domain':
                return !!x.resolvedAddress && !!walletProfileReady.get(x.resolvedAddress.toLowerCase());
            case 'address': {
                const addressQueryIndex = addresses.findIndex((y) => y.value === x.value);
                const detected = addressResults[addressQueryIndex]?.detected;
                if (!detected) return false;
                return detected.address_type === 'contract'
                    ? !!detectedTokenReady.get(x.value.toLowerCase())
                    : !!walletProfileReady.get(x.value.toLowerCase());
            }
            case 'token': {
                const tokenQueryIndex = tokens.findIndex((y) => y.value === x.value);
                return !!tokenResults[tokenQueryIndex]?.hasData;
            }
            default:
                safeUnreachable(x.type);
                return false;
        }
    });

    if (!availableEmbeds.length) return null;

    const safeActiveIndex = Math.min(activeIndex, availableEmbeds.length - 1);
    const embed = availableEmbeds[safeActiveIndex];
    const renderCard = () => {
        switch (embed.type) {
            case 'address':
                return (
                    <AddressCard key={getEntryKey(embed)} className="rounded-2xl !bg-lightBg" address={embed.value} />
                );
            case 'domain':
                return <DomainCard key={getEntryKey(embed)} className="rounded-2xl bg-lightBg" domain={embed.value} />;
            case 'token':
                return (
                    <TokenCard
                        key={getEntryKey(embed)}
                        className="rounded-2xl !bg-lightBg"
                        address={embed.value}
                        chainId={embed.chainId}
                    />
                );
            default:
                safeUnreachable(embed.type);
                return null;
        }
    };

    return (
        <div data-testid="embed-cards" {...rest} className={cn('mt-1 flex w-full flex-col gap-[6px]', rest.className)}>
            {renderCard()}
            {availableEmbeds.length > 1 ? (
                <ClickableArea className="flex justify-center gap-[6px] py-2">
                    {availableEmbeds.map((item, index) => (
                        <Indicator
                            key={getEntryKey(item)}
                            active={index === safeActiveIndex}
                            onClick={() => setActiveIndex(index)}
                        />
                    ))}
                </ClickableArea>
            ) : null}
        </div>
    );
});

interface EmbedCardsProps extends HTMLProps<HTMLDivElement> {
    post: Post;
}

export const EmbedCards = memo(function EmbedCards({ post, ...rest }: EmbedCardsProps) {
    const content = post.metadata.content?.content;
    const oembedUrl = resolveOembedUrl(post);

    // Extract links, addresses, token refs and domains
    const { addresses, ignoredLinks, links, domains, tokenRefs } = useMemo(
        () => extractEmbedResources(content, oembedUrl, post.source),
        [oembedUrl, content, post.source],
    );

    const domainResolveResults = useEnsAddresses(domains);
    const hasPendingDomains = domains.some((domain, i) => {
        if (ignoredLinks.some((link) => link.includes(domain.toLowerCase()))) return false;
        if (links.some((link) => link.includes(domain))) return false;
        const result = domainResolveResults[i];
        return !!result && isAwaitingInitialAttempt(result);
    });

    // Merge links, addresses, token refs and domains
    const embeds = useMemo(() => {
        if (!content) return EMPTY_LIST;

        const lowerIgnoredLinks = ignoredLinks.map((x) => x.toLowerCase());
        const availableDomains = domains.flatMap((domain, i) => {
            const result = domainResolveResults[i];
            if (!result?.data) return [];
            const ignored = ignoredLinks.some((link) => link.includes(domain.toLowerCase()));
            return ignored ? [] : [{ domain, resolvedAddress: result.data }];
        });

        const lowerDomains = availableDomains.map((x) => x.domain.toLowerCase());
        const embeds = [
            ...addresses
                .filter((x) => !links.some((link) => link.toLowerCase().includes(x.toLowerCase()))) // exclude addresses that are already in links
                .filter((x) => !lowerDomains.some((domain) => domain.includes(x.toLowerCase()))) // exclude addresses that are already in domains
                .filter((address) => !lowerIgnoredLinks.some((link) => link.includes(address.toLowerCase())))
                .map((address) => ({ type: 'address', value: address })),
            ...tokenRefs
                .filter((x) => !links.some((link) => link.toLowerCase().includes(x.address.toLowerCase()))) // exclude tokens that are already in links
                .map((x) => ({ type: 'token', value: x.address, chainId: x.chainId })),
            ...availableDomains
                .filter(({ domain }) => !links.some((link) => link.includes(domain))) // exclude domains in links
                .map(({ domain, resolvedAddress }) => ({ type: 'domain', value: domain, resolvedAddress })),
        ] as EmbedEntry[];

        const lowercasePostContent = content.toLowerCase();
        return sortBy(embeds, (x) => lowercasePostContent.indexOf(x.value.toLowerCase()));
    }, [addresses, ignoredLinks, domainResolveResults, domains, links, tokenRefs, content]);

    if (!embeds.length) return null;

    return <EmbedCardsInner embeds={embeds} hasPendingDomains={hasPendingDomains} {...rest} />;
});
