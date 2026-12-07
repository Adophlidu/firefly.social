'use client';

import { polymarketEventPath } from '@dimensiondev/campaign/polymarket/paths';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
    type CSSProperties,
    memo,
    type MouseEvent,
    type RefObject,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useMedia } from 'react-use';

import { campaign } from '#/app/gta6/campaign.js';
import { GetawayCar, PoliceCar } from '#/app/gta6/components/ChaseCars.js';
import { GTA6_ACCENTS, GTA6_HEAT_THRESHOLDS, type Gta6Market } from '#/app/gta6/constants.js';
import { formatPercent } from '#/app/gta6/helpers/formatPercent.js';
import { resolveTopOutcomes, type TopOutcome } from '#/app/gta6/helpers/resolveTopOutcomes.js';
import { useCountUp, useInViewOnce } from '#/app/gta6/hooks.js';
import { marketQueryOptions } from '#/app/gta6/queries.js';

interface OptionProps {
    rank: number;
    outcome: TopOutcome;
    active: boolean;
    /** Show the final values at once instead of animating to them. */
    instant: boolean;
}

const MarketOption = memo(function MarketOption({ rank, outcome, active, instant }: OptionProps) {
    const leading = rank === 1;
    const percent = useCountUp(outcome.percent, active, instant);

    return (
        <div className="flex w-full flex-col gap-1.5 rounded-[16px] border border-[#3f3266] bg-[#282046] p-3">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span
                        className={cn(
                            'font-outfit flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] leading-4 font-bold',
                            leading
                                ? 'bg-[color-mix(in_srgb,var(--gta6-accent)_20%,transparent)] text-[color:var(--gta6-accent)]'
                                : 'bg-[#334155] text-[#e2e8f0]',
                        )}
                    >
                        {rank}
                    </span>
                    <span
                        className={cn(
                            'font-outfit truncate text-[15px] leading-[22px] font-semibold',
                            leading ? 'text-white' : 'text-[#e2e8f0]',
                        )}
                    >
                        {outcome.label}
                    </span>
                </div>
                <span
                    className={cn(
                        'font-outfit shrink-0 text-[14px] leading-5 font-bold tracking-[0.5px] tabular-nums',
                        leading ? 'text-[color:var(--gta6-accent)]' : 'text-[#cbd5e1]',
                    )}
                >
                    {formatPercent(active && Math.abs(percent - outcome.percent) < 0.5 ? outcome.percent : percent)}
                </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#120e24]">
                <div
                    className={cn(
                        'h-full rounded-full',
                        { 'gta6-bar-fill': !instant },
                        leading ? 'bg-[color:var(--gta6-accent)]' : 'bg-[#64748b]',
                    )}
                    style={{ width: active ? `${outcome.percent}%` : '0%' }}
                />
            </div>
        </div>
    );
});

const MarketOptionSkeleton = memo(function MarketOptionSkeleton() {
    return (
        <div className="flex w-full flex-col gap-1.5 rounded-[16px] border border-[#3f3266] bg-[#282046] p-3">
            <div className="flex h-[22px] items-center justify-between">
                <div className="gta6-skeleton h-3 w-2/5 rounded-full bg-[#3f3266]" />
                <div className="gta6-skeleton h-3 w-8 rounded-full bg-[#3f3266]" />
            </div>
            <div className="h-2 w-full rounded-full bg-[#120e24]" />
        </div>
    );
});

// Light-trail segments between the getaway car and the police cruiser, brightest first.
const TRAIL_SEGMENTS = Array.from({ length: 7 }, (_, index) => index);

const WANTED_STARS = [1, 2, 3, 4, 5];

/** GTA wanted level as a heat meter: the more volume a market has, the more stars light up. */
const WantedLevel = memo(function WantedLevel({ volume }: { volume: number }) {
    const level = 1 + GTA6_HEAT_THRESHOLDS.filter((threshold) => volume >= threshold).length;

    return (
        <span aria-hidden className="flex items-center gap-px">
            {WANTED_STARS.map((star) => (
                <StarIcon
                    key={star}
                    variant="filled"
                    className={cn(
                        'size-3',
                        star <= level ? 'gta6-star text-[color:var(--gta6-accent)]' : 'text-[#3f3266]',
                    )}
                    style={{ '--gta6-star-index': star } as CSSProperties}
                />
            ))}
        </span>
    );
});

const CARD_RADIUS = 20;

/** Clockwise lap along the middle of the card's 1px border, starting after the top-left corner. */
function createLapPath(width: number, height: number) {
    const i = 0.5;
    const r = CARD_RADIUS - i;
    const right = width - i;
    const bottom = height - i;
    return [
        `M ${i + r} ${i}`,
        `H ${right - r}`,
        `A ${r} ${r} 0 0 1 ${right} ${i + r}`,
        `V ${bottom - r}`,
        `A ${r} ${r} 0 0 1 ${right - r} ${bottom}`,
        `H ${i + r}`,
        `A ${r} ${r} 0 0 1 ${i} ${bottom - r}`,
        `V ${i + r}`,
        `A ${r} ${r} 0 0 1 ${i + r} ${i}`,
        'Z',
    ].join(' ');
}

/** The lap path for an element's current size; undefined until it has been measured. */
function useLapPath(ref: RefObject<HTMLElement | null>) {
    const [path, setPath] = useState<string>();

    useEffect(() => {
        const element = ref.current;
        if (!element || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => {
            const { offsetWidth, offsetHeight } = element;
            if (offsetWidth && offsetHeight) setPath(createLapPath(offsetWidth, offsetHeight));
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);

    return path;
}

/** Everything below Tailwind's `md` breakpoint (619px). */
const COMPACT_QUERY = '(max-width: 618px)';

interface Props {
    market: Gta6Market;
    index: number;
}

export const MarketCard = memo(function MarketCard({ market, index }: Props) {
    const t = useTranslations();
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInViewOnce(ref);
    const accent = GTA6_ACCENTS[market.accent];
    const lapPath = useLapPath(ref);
    // Below the md breakpoint the cards are simply there: no reveal on scroll, no count-up. A card
    // that waits for the intersection observer stayed invisible in the Android app's web view.
    const isCompact = useMedia(COMPACT_QUERY, false);

    const path = polymarketEventPath(market.slug);

    // The Firefly app's web view does not open new tabs; hand the market to the app instead.
    const onClick = useCallback(
        (event: MouseEvent<HTMLAnchorElement>) => {
            if (!nativeBridgeProvider.supported) return;
            event.preventDefault();
            void campaign.openFireflyPage(path);
        },
        [path],
    );

    const { data: event, isPending } = useQuery(marketQueryOptions(market.slug));

    const outcomes = useMemo(() => (event ? resolveTopOutcomes(event) : []), [event]);
    const volume = event?.volume ?? Number.NaN;
    const formattedVolume = Number.isFinite(volume) ? `$${nFormatter(volume, 1).toUpperCase()}` : null;

    return (
        <div
            ref={ref}
            className={inView ? 'gta6-card-reveal' : 'md:opacity-0'}
            style={{ '--gta6-delay': `${(index % 3) * 90}ms` } as CSSProperties}
        >
            <a
                href={`https://firefly.social${path}`}
                target="_blank"
                rel="noreferrer noopener"
                onClick={onClick}
                className="gta6-card relative flex h-full flex-col gap-1.5 rounded-[20px] border border-[#3f3266] bg-[#1d1636] p-6 shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] outline-hidden focus-visible:ring-2 focus-visible:ring-white max-md:p-4"
                style={{ '--gta6-accent': accent.color } as CSSProperties}
            >
                {lapPath ? (
                    <span
                        aria-hidden
                        className="gta6-race"
                        style={{ '--gta6-lap-path': `path("${lapPath}")` } as CSSProperties}
                    >
                        {TRAIL_SEGMENTS.map((index) => (
                            <span
                                key={index}
                                className="gta6-race-trail"
                                style={{ '--gta6-trail-index': index } as CSSProperties}
                            />
                        ))}
                        <PoliceCar className="gta6-race-cop" />
                        <GetawayCar className="gta6-race-car" />
                    </span>
                ) : null}
                <div className="flex w-full items-center justify-between gap-3">
                    <span
                        className="flex items-center gap-1.5 rounded-[12px] border border-[color:var(--gta6-accent)] px-2 py-0.5 text-[color:var(--gta6-accent)]"
                        style={{ backgroundColor: accent.deep }}
                    >
                        <span className="gta6-live-dot relative size-1.5 rounded-full bg-current" />
                        <span className="font-outfit text-[11px] leading-4 font-bold">{t(`tags.${market.tag}`)}</span>
                    </span>
                    {formattedVolume ? (
                        <span className="flex items-center gap-2">
                            <WantedLevel volume={volume} />
                            <span className="font-outfit text-[11px] leading-4 font-semibold text-[#cbd5e1]">
                                {t('markets.volume', { volume: formattedVolume })}
                            </span>
                        </span>
                    ) : isPending ? (
                        <span className="gta6-skeleton h-3 w-14 rounded-full bg-[#3f3266]" />
                    ) : null}
                </div>

                <div className="flex h-[60px] w-full flex-col justify-center pt-[5px]">
                    <h3 className="font-chivo line-clamp-2 text-[20px] leading-[27.5px] font-bold text-white">
                        {event?.title || market.title}
                    </h3>
                </div>

                <div className="flex w-full flex-col gap-2.5 pt-[14px]">
                    {outcomes.length ? (
                        outcomes.map((outcome, i) => (
                            <MarketOption
                                key={outcome.id}
                                rank={i + 1}
                                outcome={outcome}
                                active={inView || isCompact}
                                instant={isCompact}
                            />
                        ))
                    ) : isPending ? (
                        <>
                            <MarketOptionSkeleton />
                            <MarketOptionSkeleton />
                        </>
                    ) : (
                        <div className="flex h-[134px] w-full items-center justify-center rounded-[16px] border border-[#3f3266] bg-[#282046] px-4 text-center text-[13px] leading-[18px] font-medium text-[#94a3b8]">
                            {t('markets.unavailable')}
                        </div>
                    )}
                </div>
            </a>
        </div>
    );
});
