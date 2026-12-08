'use client';

import { ExploreType } from '@dimensiondev/enums';
import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState } from 'react';

import { ChannelTippy } from '#/components/Channel/ChannelTippy.js';
import { Link } from '#/components/Link.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getChannelUrl } from '#/helpers/getChannelUrl.js';
import { getSuggestedChannelsSeed } from '#/helpers/getSuggestedChannelsSeed.js';
import { packRows } from '#/helpers/packRows.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { getTrendingChannels } from '#/providers/firefly/worker/getTrendingChannels.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

// Matches gap-2.5 on the rows below.
const CHIP_GAP = 10;

function SuggestedChannelItem({ channel, index }: { channel: Channel; index: number }) {
    return (
        <ChannelTippy channel={channel}>
            <Link
                data-chip-index={index}
                className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-lightBottom px-3 dark:bg-primaryBottom"
                href={getChannelUrl(channel)}
            >
                <Avatar className="rounded-full" src={channel.imageUrl} size={15} alt={channel.name} />
                <span className="text-medium font-bold text-main">{channel.name}</span>
                <SocialSourceIcon mono source={channel.source} size={15} className="shrink-0 text-secondary" />
            </Link>
        </ChannelTippy>
    );
}

/**
 * Measures the chips once they are laid out in order, then regroups them into rows that leave as
 * little space at the right edge as possible. Runs before paint, so the first order never shows.
 */
function usePackedRows(channels: Channel[] | undefined) {
    const containerRef = useRef<HTMLDivElement>(null);
    // Keyed by the list the rows were computed for, so a new list renders in order until measured.
    const [packed, setPacked] = useState<{ channels: Channel[]; rows: number[][] }>();

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container || !channels?.length) return;

        const widths: number[] = [];
        container.querySelectorAll<HTMLElement>('[data-chip-index]').forEach((chip) => {
            widths[Number(chip.dataset.chipIndex)] = chip.getBoundingClientRect().width;
        });

        let lastWidth = 0;
        const layout = () => {
            const width = container.clientWidth;
            if (width === lastWidth) return;
            lastWidth = width;
            setPacked({ channels, rows: packRows(widths, width, CHIP_GAP) });
        };
        layout();

        const observer = new ResizeObserver(layout);
        observer.observe(container);
        return () => observer.disconnect();
    }, [channels]);

    return { containerRef, rows: packed && packed.channels === channels ? packed.rows : undefined };
}

export function SuggestedChannelsCard() {
    const seed = getSuggestedChannelsSeed(useFireflyAccountId());
    const { data, isLoading, isError } = useQuery({
        queryKey: ['suggest-channels', seed],
        staleTime: STALE_TIMES.MINUTE_5,
        // One retry: a failing request hides the card instead of holding the skeleton (#12578 L2).
        retry: 1,
        queryFn: () => getTrendingChannels(seed),
    });
    const { containerRef, rows } = usePackedRows(data);

    if (isError) return null;
    if (isLoading) return <CardSkeleton height={160} />;
    if (!data?.length) return null;

    return (
        <section>
            <AsideTitle
                caption={<Trans>Trending Clubs</Trans>}
                more={
                    <Link className="text-medium text-highlight" href={resolveExploreUrl(ExploreType.TopChannels)}>
                        <Trans>More</Trans>
                    </Link>
                }
            />
            {/* Christmas skin hook; unstyled otherwise. */}
            <div className="rounded-xl bg-bg p-3" data-festive="aside-card" data-festive-drift="c">
                <div ref={containerRef} className={cn('flex gap-2.5', rows ? 'flex-col' : 'flex-wrap')}>
                    {rows
                        ? rows.map((row) => (
                              <div key={row.join()} className="flex gap-2.5">
                                  {row.map((index) => (
                                      <SuggestedChannelItem key={data[index].id} channel={data[index]} index={index} />
                                  ))}
                              </div>
                          ))
                        : data.map((channel, index) => (
                              <SuggestedChannelItem key={channel.id} channel={channel} index={index} />
                          ))}
                </div>
            </div>
        </section>
    );
}
