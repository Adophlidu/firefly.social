'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useQueries } from '@tanstack/react-query';
import { first, sortBy } from 'lodash-es';
import { type HTMLProps, memo, useCallback, useMemo, useState } from 'react';

import { AddressCard, AddressCardIndicator } from '#/components/EmbedCards/AddressCard.js';
import { DomainCard, DomainCardIndicator } from '#/components/EmbedCards/DomainCard.js';
import { extractEmbedResources, isAvailableAddress } from '#/components/EmbedCards/helpers.js';
import { TokenCard, TokenCardIndicator } from '#/components/EmbedCards/TokenCard.js';
import { resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import { useEnsAddresses } from '#/hooks/useEnsAddress.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import { searchToken } from '#/providers/firefly/worker/searchToken.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface EmbedEntry {
    type: 'address' | 'domain' | 'token';
    value: string;
    /** The smart-tag chain — set for `token` entries only. */
    chainId?: number;
}

interface EmbedCardsInnerProps extends HTMLProps<HTMLDivElement> {
    embeds: EmbedEntry[];
}

const EmbedCardsInner = memo<EmbedCardsInnerProps>(function EmbedCardsInner({ embeds, ...rest }) {
    const addresses = embeds.filter((x) => x.type === 'address');
    const addressQueries = useQueries({
        queries: addresses.map(({ value: address }) => ({
            queryKey: ['detect-address', address.toLowerCase()],
            queryFn: () => fireflyWalletProvider.detectAddress(address),
        })),
        combine(result) {
            return result.map((query) => {
                const list = query.data?.list.filter(isAvailableAddress);
                return list || EMPTY_LIST;
            });
        },
    });

    const tokens = embeds.filter((x) => x.type === 'token');
    const tokenQueries = useQueries({
        queries: tokens.map(({ value: address, chainId }) => ({
            // Same key as useTokenInfo({ address, chain_id }) — shares its cache.
            queryKey: ['token', { address, chain_id: chainId }],
            queryFn: () => searchToken({ address, chain_id: chainId }),
        })),
        combine(result) {
            return result.map((query) => !!query.data);
        },
    });

    // Availability is tracked per entry with a type-prefixed key, so a token and a wallet
    // card for the same address never toggle each other.
    const entryKey = (x: EmbedEntry) => `${x.type}:${x.value}`;
    const [unavailableEmbeds, setUnavailableEmbeds] = useState<string[]>([]);
    const handleAvailableUpdate = useCallback((data: string, available: boolean) => {
        if (available) {
            setUnavailableEmbeds((prev) => prev.filter((x) => x !== data));
        } else {
            setUnavailableEmbeds((prev) => [...prev, data]);
        }
    }, []);

    const availableEmbeds = embeds.filter((x) => {
        if (unavailableEmbeds.includes(entryKey(x))) return false;

        switch (x.type) {
            case 'domain':
                return true;
            case 'address':
                const addressQueryIndex = addresses.findIndex((y) => y.value === x.value);
                return first(addressQueries[addressQueryIndex]);
            case 'token':
                const tokenQueryIndex = tokens.findIndex((y) => y.value === x.value);
                return tokenQueries[tokenQueryIndex];
            default:
                safeUnreachable(x.type);
                return false;
        }
    });

    const [activeIndex, setActiveIndex] = useState(0);
    const hasAvailableItems = availableEmbeds.length > 0;
    if (!hasAvailableItems) return null;

    const embed = availableEmbeds[activeIndex];
    const renderCard = () => {
        switch (embed.type) {
            case 'address':
                return <AddressCard key={entryKey(embed)} className="rounded-2xl !bg-lightBg" address={embed.value} />;
            case 'domain':
                return <DomainCard key={entryKey(embed)} className="rounded-2xl bg-lightBg" domain={embed.value} />;
            case 'token':
                return (
                    <TokenCard
                        key={entryKey(embed)}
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
        <div {...rest} className={cn('mt-1 flex w-full flex-col gap-[6px]', rest.className)}>
            {renderCard()}
            {availableEmbeds.length > 1 ? (
                <ClickableArea className="flex justify-center gap-[6px] py-2">
                    {availableEmbeds.map((item, index) => {
                        const active = index === activeIndex;
                        const handleClick = () => setActiveIndex(index);
                        switch (item.type) {
                            case 'address':
                                return (
                                    <AddressCardIndicator
                                        key={entryKey(item)}
                                        address={item.value}
                                        active={active}
                                        onClick={handleClick}
                                        data={entryKey(item)}
                                        onAvailableUpdate={handleAvailableUpdate}
                                    />
                                );
                            case 'domain':
                                return (
                                    <DomainCardIndicator
                                        key={entryKey(item)}
                                        domain={item.value}
                                        active={active}
                                        onClick={handleClick}
                                        data={entryKey(item)}
                                        onAvailableUpdate={handleAvailableUpdate}
                                    />
                                );
                            case 'token':
                                return (
                                    <TokenCardIndicator
                                        key={entryKey(item)}
                                        address={item.value}
                                        chainId={item.chainId}
                                        active={active}
                                        onClick={handleClick}
                                        data={entryKey(item)}
                                        onAvailableUpdate={handleAvailableUpdate}
                                    />
                                );
                            default:
                                safeUnreachable(item.type);
                                return null;
                        }
                    })}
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

    // Merge links, addresses, token refs and domains
    const embeds = useMemo(() => {
        if (!content) return EMPTY_LIST;

        const lowerIgnoredLinks = ignoredLinks.map((x) => x.toLowerCase());
        const availableDomains = domains.filter((domain, i) => {
            const result = domainResolveResults[i];
            if (!result.data) return result.data;
            const ignored = ignoredLinks.some((link) => link.includes(domain.toLowerCase()));
            return !ignored;
        });

        const lowerDomains = availableDomains.map((x) => x.toLowerCase());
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
                .filter((domain) => !links.some((link) => link.includes(domain))) // exclude domains in links
                .map((domain) => ({ type: 'domain', value: domain })),
        ] as EmbedEntry[];

        const lowercasePostContent = content.toLowerCase();
        return sortBy(embeds, (x) => lowercasePostContent.indexOf(x.value.toLowerCase()));
    }, [addresses, ignoredLinks, domainResolveResults, domains, links, tokenRefs, content]);

    if (!embeds.length) return null;

    return <EmbedCardsInner embeds={embeds} {...rest} />;
});
