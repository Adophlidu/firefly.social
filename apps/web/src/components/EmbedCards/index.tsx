'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { classNames } from '@dimensiondev/utils/classNames';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useQueries } from '@tanstack/react-query';
import { first, sortBy } from 'lodash-es';
import { type HTMLProps, memo, useCallback, useMemo, useState } from 'react';

import { AddressCard, AddressCardIndicator } from '#/components/EmbedCards/AddressCard.js';
import { DomainCard, DomainCardIndicator } from '#/components/EmbedCards/DomainCard.js';
import { extractEmbedResources, isAvailableAddress } from '#/components/EmbedCards/helpers.js';
import { resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import { useEnsAddresses } from '#/hooks/useEnsAddress.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface EmbedEntry {
    type: 'address' | 'domain';
    value: string;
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

    const [unavailableEmbeds, setUnavailableEmbeds] = useState<string[]>([]);
    const handleAvailableUpdate = useCallback((data: string, available: boolean) => {
        if (available) {
            setUnavailableEmbeds((prev) => prev.filter((x) => x !== data));
        } else {
            setUnavailableEmbeds((prev) => [...prev, data]);
        }
    }, []);

    const availableEmbeds = embeds.filter((x) => {
        if (unavailableEmbeds.includes(x.value)) return false;

        switch (x.type) {
            case 'domain':
                return true;
            case 'address':
                const addressQueryIndex = addresses.findIndex((y) => y.value === x.value);
                return first(addressQueries[addressQueryIndex]);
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
                return <AddressCard key={embed.value} className="rounded-2xl !bg-lightBg" address={embed.value} />;
            case 'domain':
                return <DomainCard key={embed.value} className="rounded-2xl bg-lightBg" domain={embed.value} />;
            default:
                safeUnreachable(embed.type);
                return null;
        }
    };

    return (
        <div {...rest} className={classNames('mt-1 flex w-full flex-col gap-[6px]', rest.className)}>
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
                                        key={item.value}
                                        address={item.value}
                                        active={active}
                                        onClick={handleClick}
                                        data={item.value}
                                        onAvailableUpdate={handleAvailableUpdate}
                                    />
                                );
                            case 'domain':
                                return (
                                    <DomainCardIndicator
                                        key={item.value}
                                        domain={item.value}
                                        active={active}
                                        onClick={handleClick}
                                        data={item.value}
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

    // Extract links, addresses and domains
    const { addresses, ignoredLinks, links, domains } = useMemo(
        () => extractEmbedResources(content, oembedUrl),
        [oembedUrl, content],
    );

    const domainResolveResults = useEnsAddresses(domains);

    // Merge links, addresses and domains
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
            ...availableDomains
                .filter((domain) => !links.some((link) => link.includes(domain))) // exclude domains in links
                .map((domain) => ({ type: 'domain', value: domain })),
        ] as EmbedEntry[];

        const lowercasePostContent = content.toLowerCase();
        return sortBy(embeds, (x) => lowercasePostContent.indexOf(x.value.toLowerCase()));
    }, [addresses, ignoredLinks, domainResolveResults, domains, links, content]);

    if (!embeds.length) return null;

    return <EmbedCardsInner embeds={embeds} {...rest} />;
});
