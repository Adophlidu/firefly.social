'use client';

import HyperliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { PredictionPlatform, type SocialSource, Source } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { cn } from '@dimensiondev/utils/cn';
import { getChainIcon } from '@dimensiondev/web3/chains/getChainIcon';
import { useLingui } from '@lingui/react/macro';
import { type AnchorHTMLAttributes, memo, type ReactNode, useEffect, useRef, useState } from 'react';

import { EntityHoverCard } from '#/EntityHoverCard.js';
import {
    fireflyLinkPlatformName,
    type FireflyLinkPredictionPlatform,
    type FireflyLinkSocialSource,
    type FireflyLinkTarget,
    resolveFireflyLinkHref,
    resolveFireflyLinkPendingLabel,
} from '#/fireflyLinkData.js';
import { type FireflyLinkDisplay, isFireflyLinkStatic, loadFireflyLinkDisplay } from '#/fireflyLinkFetch.js';
import { SocialEntityLinkHover } from '#/SocialEntityLinkHover.js';

export type { FireflyLinkTarget } from '#/fireflyLinkData.js';
export { parseFireflyLinkUrl } from '#/fireflyLinkData.js';
export type { FireflyLinkDisplay } from '#/fireflyLinkFetch.js';

const SOCIAL_SOURCE: Record<FireflyLinkSocialSource, SocialSource> = {
    farcaster: Source.Farcaster,
    lens: Source.Lens,
    x: Source.Twitter,
    bsky: Source.Bsky,
};

const PREDICTION_PLATFORM: Record<FireflyLinkPredictionPlatform, PredictionPlatform> = {
    polymarket: PredictionPlatform.Polymarket,
    opinion: PredictionPlatform.Opinion,
};

/** People, wallets and coins are round; events, clubs and articles are rounded squares. */
function isRoundIcon(target: FireflyLinkTarget): boolean {
    return target.kind !== 'prediction' && target.kind !== 'club' && target.kind !== 'article';
}

/** Image derived from identity alone (no Firefly request). */
function derivedImage(target: FireflyLinkTarget): string | undefined {
    if (target.kind === 'perps') {
        return `https://app.hyperliquid.xyz/coins/${encodeURIComponent(target.coin)}.svg`;
    }
    return undefined;
}

/** Deterministic two-color disc for an address, so wallets differ before their avatar loads. */
function AddressDisc({ address }: { address: string }) {
    let hash = 0;
    for (const char of address.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) % 2 ** 32;

    const from = hash % 360;
    const to = (from + 40 + (Math.floor(hash / 512) % 120)) % 360;
    return (
        <span
            className="block size-full rounded-full"
            style={{ background: `linear-gradient(135deg, hsl(${from} 70% 60%), hsl(${to} 70% 45%))` }}
        />
    );
}

function ChainImage({ chainId }: { chainId: number }) {
    const src = getChainIcon(chainId);
    if (!src) return <LinkIcon variant="filled" className="size-full" />;
    // Chain icons are static files on firefly.social, not on the Next image allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="block size-full rounded-full" />;
}

/** Tier 2 / 3: what the chip shows before (or instead of) the entity's own image. */
function FallbackIcon({ target }: { target: FireflyLinkTarget }) {
    switch (target.kind) {
        case 'post':
        case 'profile':
        case 'club':
            return <SocialSourceIcon source={SOCIAL_SOURCE[target.source]} size={16} className="size-full" />;
        case 'prediction':
            return <PredictionPlatformIcon platform={PREDICTION_PLATFORM[target.platform]} className="size-full" />;
        case 'wallet':
        case 'predictionTrader':
            return <AddressDisc address={target.address} />;
        case 'token':
            return target.market === 'dex' ? (
                <ChainImage chainId={target.chainId} />
            ) : (
                <DollarCircleIcon variant="filled" className="size-full" />
            );
        case 'tx':
            return <ChainImage chainId={target.chainId} />;
        case 'perps':
            return <HyperliquidIcon className="size-full" />;
        case 'article':
            return <DocumentTextIcon variant="filled" className="size-full" />;
        case 'search':
            return <SearchIcon variant="filled" className="size-full" />;
        case 'predictionCategory':
            return <ChartBarIcon variant="filled" className="size-full" />;
    }
}

/**
 * Small mark on top of an entity image saying where it lives; null when the image already says it.
 * A function, not a component: `<Badge />` is always truthy and left an empty circle.
 */
function badgeFor(target: FireflyLinkTarget): ReactNode {
    switch (target.kind) {
        case 'post':
        case 'profile':
        case 'club':
            return <SocialSourceIcon source={SOCIAL_SOURCE[target.source]} size={8} className="size-full" />;
        case 'prediction':
        case 'predictionTrader':
            return <PredictionPlatformIcon platform={PREDICTION_PLATFORM[target.platform]} className="size-full" />;
        case 'token':
            return target.market === 'dex' ? <ChainImage chainId={target.chainId} /> : null;
        default:
            return null;
    }
}

function LinkIconBox({ target, image }: { target: FireflyLinkTarget; image?: string }) {
    const resource = useResourceFallback([image, derivedImage(target)]);
    const showImage = !!resource.src && !resource.failed;
    const loaded = showImage && !resource.loading;
    const round = isRoundIcon(target);
    const badge = loaded && image && resource.src === image ? badgeFor(target) : null;
    const imageRef = useRef<HTMLImageElement>(null);
    const { onLoad } = resource;
    const waiting = showImage && resource.loading;

    // A server-rendered image can finish before hydration attaches onLoad.
    useEffect(() => {
        const node = imageRef.current;
        if (waiting && node?.complete && node.naturalWidth > 0) onLoad();
    }, [waiting, resource.src, onLoad]);

    return (
        <span className="text-second relative inline-block size-[1em] shrink-0">
            {showImage ? (
                // Entity images come from many hosts (Firefly media, CoinGecko, Bluesky CDN).
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    ref={imageRef}
                    src={resource.src}
                    alt=""
                    className={cn(
                        'absolute inset-0 size-full object-cover',
                        round ? 'rounded-full' : 'rounded-[3px]',
                        loaded ? null : 'opacity-0',
                    )}
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : null}
            {loaded ? null : (
                <span className="absolute inset-0 flex items-center justify-center">
                    <FallbackIcon target={target} />
                </span>
            )}
            {badge ? (
                <span className="bg-primaryBottom absolute -bottom-[0.15em] -right-[0.2em] size-[0.55em] overflow-hidden rounded-full">
                    {badge}
                </span>
            ) : null}
        </span>
    );
}

/**
 * True once the element has come near the viewport; stays true.
 * Takes the element itself, not a ref: the hover card re-mounts the anchor after hydration.
 */
function useSeen(element: HTMLElement | null, enabled: boolean): boolean {
    const [seen, setSeen] = useState(false);

    useEffect(() => {
        if (!enabled || seen) return;
        if (!element) return;
        if (typeof IntersectionObserver === 'undefined') {
            setSeen(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                setSeen(true);
                observer.disconnect();
            },
            { rootMargin: '200px 0px' },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [element, enabled, seen]);

    return seen;
}

type LoadState = { status: 'pending' | 'failed' } | { status: 'done'; display: FireflyLinkDisplay | null };

/** Loads display data once the chip is on screen; the shared cache makes repeats free. */
function useFireflyLinkDisplay(target: FireflyLinkTarget, enabled: boolean, inView: boolean): LoadState {
    const [state, setState] = useState<LoadState>({ status: 'pending' });
    // Depend on a primitive, not the target object a parent may rebuild each render.
    const serialized = JSON.stringify(target);

    useEffect(() => {
        if (!enabled || !inView) return;
        let cancelled = false;
        setState({ status: 'pending' });
        loadFireflyLinkDisplay(JSON.parse(serialized) as FireflyLinkTarget).then(
            (display) => {
                if (!cancelled) setState({ status: 'done', display });
            },
            () => {
                if (!cancelled) setState({ status: 'failed' });
            },
        );
        return () => {
            cancelled = true;
        };
    }, [serialized, enabled, inView]);

    return state;
}

export interface FireflyLinkProps extends Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    'children' | 'href' | 'target'
> {
    target: FireflyLinkTarget;
    /** The link as written. Defaults to the canonical firefly.social URL of `target`. */
    href?: string;
    /** The link text as written; shown until (or instead of) the fetched name. */
    label?: string;
    /** Skip the fetch and render this display data (demos, tests). null renders the identity label. */
    display?: FireflyLinkDisplay | null;
    /** Force the pending shimmer. */
    pending?: boolean;
}

/** Inline chip linking to a firefly.social page: icon + the entity's name, sized to the surrounding text. */
export const FireflyLink = memo(function FireflyLink({
    target,
    href: hrefProp,
    label,
    display: displayProp,
    pending: pendingProp = false,
    className,
    ...rest
}: FireflyLinkProps) {
    const { t } = useLingui();
    const shouldFetch = displayProp === undefined && !isFireflyLinkStatic(target);
    const [anchorElement, setAnchorElement] = useState<HTMLAnchorElement | null>(null);
    const seen = useSeen(anchorElement, shouldFetch);
    const state = useFireflyLinkDisplay(target, shouldFetch, seen);

    const display = displayProp !== undefined ? displayProp : state.status === 'done' ? state.display : null;
    const pending = pendingProp || (shouldFetch && state.status === 'pending');
    const fallback = resolveFireflyLinkPendingLabel(target);
    // A tx is identified by its hash; link text like "Firefly" or "here" names nothing.
    const writtenLabel = target.kind === 'tx' ? undefined : label;
    const platform = target.kind === 'post' ? fireflyLinkPlatformName(target.source) : '';
    const genericLabel = target.kind === 'post' ? t`${platform} post` : target.kind === 'article' ? t`Article` : '';
    const primary = display?.primary ?? writtenLabel ?? fallback?.primary ?? genericLabel;
    const secondary: ReactNode = display ? display.secondary : writtenLabel ? undefined : fallback?.secondary;
    const href = hrefProp ?? resolveFireflyLinkHref(target, SITE_URL_OFFICIAL);

    const anchor = (
        <a
            {...rest}
            ref={setAnchorElement}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={[primary, typeof secondary === 'string' ? secondary : undefined].filter(Boolean).join(' · ')}
            data-firefly-link={target.kind}
            className={cn(
                'bg-lightBg hover:bg-line text-main mx-px inline-flex max-w-full items-center gap-[0.3em] whitespace-nowrap rounded-md px-[0.35em] align-bottom font-medium no-underline transition-colors',
                className,
            )}
        >
            <LinkIconBox target={target} image={display?.image} />
            <span className={cn('min-w-0 max-w-[16em] truncate', pending ? 'animate-pulse' : null)}>{primary}</span>
            {secondary ? (
                <span className="text-second min-w-0 max-w-[12em] truncate font-normal">{secondary}</span>
            ) : null}
        </a>
    );

    if (target.kind !== 'profile' && target.kind !== 'club') return anchor;

    return (
        <EntityHoverCard content={<SocialEntityLinkHover target={target} label={primary} image={display?.image} />}>
            <span className="inline-flex max-w-full align-bottom">{anchor}</span>
        </EntityHoverCard>
    );
});
