'use client';

import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { RENAISS_GRADIENT } from '@dimensiondev/renaiss/constants';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getBuybackOfferTierKey } from '@dimensiondev/renaiss/getBuybackOfferTierKey';
import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import { getCommunityOfferRate } from '@dimensiondev/renaiss/getCommunityOfferRate';
import { isBuybackOfferExpired } from '@dimensiondev/renaiss/isBuybackOfferExpired';
import type { BuybackOffer, CollectionCard } from '@dimensiondev/renaiss/types';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useCallback, useState } from 'react';

import { BbbvInfoIcon } from '#/components/Cards/shared/BbbvInfoIcon.js';
import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { BuybackCountdown } from '#/components/Cards/shared/BuybackCountdown.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { CARDS_BLOCK_BACKGROUND, CARDS_RAINBOW_CONIC_GRADIENT } from '#/components/Cards/shared/cardsSurfaces.js';
import { TierBadge } from '#/components/Cards/shared/TierBadge.js';
import { Link } from '#/components/Link.js';
import { openCardViewerModal } from '#/controllers/openCardViewerModal.js';
import { refreshBuybackOffers } from '#/helpers/cards/refreshBuybackOffers.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface CollectionCardCellProps {
    card: CollectionCard;
    /** A live buyback offer for this card; the cell shows the offer bar and the Accept button. */
    offer?: BuybackOffer | null;
    onAccept?: (offer: BuybackOffer) => void;
    accepting?: boolean;
    /** Disables the Accept button, e.g. during the cooldown after another card was sold. */
    acceptDisabled?: boolean;
    showTier?: boolean;
    /** The card detail is still loading (v2 offers carry no name or image): image and name pulse. */
    detailLoading?: boolean;
    className?: string;
}

export const CollectionCardCell = memo(function CollectionCardCell({
    card,
    offer,
    onAccept,
    accepting = false,
    acceptDisabled = false,
    showTier = false,
    detailLoading = false,
    className,
}: CollectionCardCellProps) {
    const { t } = useLingui();
    const [expiredOfferKey, setExpiredOfferKey] = useState<string | null>(null);
    const offerKey = offer ? getBuybackOfferTierKey(offer) : null;
    const activeOffer = offer && expiredOfferKey !== offerKey && !isBuybackOfferExpired(offer) ? offer : null;

    // The tier ran out: hide it and ask for the next one (the backend serves the current tier).
    const onExpire = useCallback(() => {
        setExpiredOfferKey(offerKey);
        refreshBuybackOffers();
    }, [offerKey]);

    const name = card.name ?? t`Unknown card`;
    const { series, title } = splitCardName(name, card.setName);
    const bbbv = card.buybackBaseValueInUsd ?? activeOffer?.buybackBaseValueInUsd ?? null;

    const onZoom = useCallback(() => {
        if (!card.frontImageUrl) return;
        const images = [{ src: card.frontImageUrl, alt: t`Front of ${name}` }];
        if (card.backImageUrl) images.push({ src: card.backImageUrl, alt: t`Back of ${name}` });
        openCardViewerModal({ images, index: 0, title: name });
    }, [card.frontImageUrl, card.backImageUrl, name, t]);

    // Like renaiss.xyz, the Renaiss rainbow fades in behind the cell as a 2px border with a soft glow
    // under it, here spinning around the cell. It shows on hover (pointer devices only) and keyboard
    // focus; the cell being sold keeps it so the sale in progress stays visible.
    const highlight = accepting
        ? 'opacity-100'
        : 'opacity-0 [@media(hover:hover)]:group-hover:opacity-100 group-has-[:focus-visible]:opacity-100';

    return (
        <div
            className={cn('group relative isolate rounded-[18px] p-0.5', className)}
            data-highlighted={accepting || undefined}
        >
            <RainbowRing
                active={accepting}
                className={cn(
                    'inset-1 blur-lg dark:inset-0',
                    accepting ? 'opacity-60 dark:opacity-80' : 'opacity-0',
                    accepting
                        ? null
                        : 'group-has-[:focus-visible]:opacity-60 dark:group-has-[:focus-visible]:opacity-80 [@media(hover:hover)]:group-hover:opacity-60 dark:[@media(hover:hover)]:group-hover:opacity-80',
                )}
            />
            <RainbowRing active={accepting} className={cn('inset-0', highlight)} />
            <div className={cn('relative flex h-full flex-col gap-3 rounded-2xl p-4', CARDS_BLOCK_BACKGROUND)}>
                {/* Stretched link: the whole cell opens the card; the buttons sit above it. */}
                <Link
                    href={RouteResolver.card(card.tokenId)}
                    aria-label={name}
                    className="absolute inset-0 z-0 rounded-2xl outline-none"
                />

                <div className="pointer-events-none relative">
                    <CardImage
                        src={card.frontImageUrl}
                        alt={name}
                        className={cn('aspect-square w-full', detailLoading ? 'animate-pulse' : null)}
                        imageClassName="transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-105"
                    />
                    {showTier && card.tier ? <TierBadge tier={card.tier} className="absolute left-2 top-2" /> : null}
                    {card.frontImageUrl ? (
                        <button
                            type="button"
                            aria-label={t`Preview ${name}`}
                            className="pointer-events-auto absolute right-2 top-2 z-10 flex size-7 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                onZoom();
                            }}
                        >
                            <SearchIcon width={14} height={14} />
                        </button>
                    ) : null}
                </div>

                <div className="pointer-events-none flex flex-col gap-1">
                    {series ? <p className="line-clamp-2 text-xs font-medium leading-4 text-third">{series}</p> : null}
                    {detailLoading && !card.name ? (
                        <div className="h-5 w-3/4 animate-pulse rounded bg-lightBg" data-testid="card-name-loading" />
                    ) : (
                        <p className="line-clamp-2 text-sm font-semibold leading-5 text-main">{title}</p>
                    )}
                </div>

                <div className="pointer-events-none mt-auto flex min-h-[67px] flex-col justify-center">
                    {activeOffer ? (
                        <OfferFooter
                            offer={activeOffer}
                            bbbv={bbbv}
                            onAccept={onAccept}
                            accepting={accepting}
                            acceptDisabled={acceptDisabled}
                            onExpire={onExpire}
                        />
                    ) : (
                        <div className="flex justify-center">
                            <BbbvPill valueInCents={bbbv} withInfo />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
});

/**
 * A layer behind the cell filled with the Renaiss rainbow as a conic gradient that spins around the
 * cell; the cell covers all of it but the 2px edge. The spin runs only while the layer shows (hover,
 * focus, or `active`) and stops under reduced motion.
 */
function RainbowRing({ active, className }: { active: boolean; className?: string }) {
    return (
        <div
            aria-hidden
            className={cn(
                'pointer-events-none absolute -z-10 overflow-hidden rounded-[inherit] transition-opacity duration-300',
                className,
            )}
        >
            {/* A square as wide as twice the cell, centered, so it covers the cell at any angle. */}
            <div
                className={cn(
                    'absolute left-1/2 top-1/2 -ml-[100%] -mt-[100%] aspect-square w-[200%] animate-[spin_3s_linear_infinite] motion-reduce:animate-none',
                    active
                        ? null
                        : '[animation-play-state:paused] group-has-[:focus-visible]:[animation-play-state:running] [@media(hover:hover)]:group-hover:[animation-play-state:running]',
                )}
                style={{ backgroundImage: CARDS_RAINBOW_CONIC_GRADIENT }}
            />
        </div>
    );
}

interface OfferFooterProps {
    offer: BuybackOffer;
    bbbv: string | null;
    onAccept?: (offer: BuybackOffer) => void;
    accepting: boolean;
    acceptDisabled: boolean;
    onExpire: () => void;
}

function OfferFooter({ offer, bbbv, onAccept, accepting, acceptDisabled, onExpire }: OfferFooterProps) {
    const { t } = useLingui();
    // Without a BBBV the rate is unknown: the line is left out rather than guessed (BBBV reads `$--`).
    const rate = getCommunityOfferRate({ buybackAmountInUsdt: offer.buybackAmountInUsdt, buybackBaseValueInUsd: bbbv });
    const percent = rate === null ? null : `${Math.round(rate * 100)}%`;
    const instantPrice = formatUsdtBaseUnits(offer.buybackAmountInUsdt);
    const bbbvText = formatUsdCents(bbbv);
    const canAccept = !!onAccept;

    // Desktop swaps the info bar for the Accept button on hover / focus; touch screens show both. A
    // sale in progress pins the button (and its spinner) whether the pointer is still there or not:
    // the wallet's PIN prompt takes the pointer away.
    return (
        <>
            <div
                className={cn('rounded-lg px-2 pt-1.5 text-main', {
                    'md:hidden': accepting,
                    'md:group-focus-within:hidden md:group-hover:hidden': canAccept && !accepting,
                })}
                style={{ backgroundImage: RENAISS_GRADIENT }}
            >
                {percent ? (
                    <p className="flex items-center justify-center gap-1 text-[11px] font-semibold leading-[14px] text-main">
                        <Trans>{percent} Community Offer</Trans>
                    </p>
                ) : null}
                <div className="flex items-center justify-center p-2">
                    <div className="flex flex-1 flex-col items-center">
                        <span className="text-[11px] font-semibold leading-[14px] text-second">
                            <Trans>Instant Price</Trans>
                        </span>
                        <span className="font-mono text-base font-semibold tabular-nums leading-5 text-main">
                            {instantPrice}
                        </span>
                    </div>
                    <span className="text-[11.5px] font-medium text-second" aria-hidden>
                        /
                    </span>
                    <div className="flex flex-1 flex-col items-center">
                        <span className="flex items-center gap-0.5 text-[11px] font-semibold leading-[14px] text-second">
                            <Trans>BBBV</Trans>
                            <BbbvInfoIcon />
                        </span>
                        <span className="font-mono text-base font-semibold tabular-nums leading-5 text-main">
                            {bbbvText}
                        </span>
                    </div>
                </div>
            </div>
            {canAccept ? (
                <div
                    className={cn(
                        'pointer-events-auto relative z-10 mt-2 flex flex-col items-center gap-2 md:mt-0',
                        accepting ? 'md:flex' : 'md:hidden md:group-focus-within:flex md:group-hover:flex',
                    )}
                >
                    <ClickableButton
                        aria-label={t`Accept buyback for ${instantPrice}`}
                        loading={accepting}
                        disabled={acceptDisabled}
                        className="h-10 w-full rounded-full bg-gradient-to-r from-[#6B56D6] to-[#EC4E9D] px-6 text-sm font-medium leading-5 text-white transition-opacity hover:opacity-90"
                        onClick={() => onAccept?.(offer)}
                    >
                        <Trans>Accept for {instantPrice}</Trans>
                    </ClickableButton>
                    <BuybackCountdown expiresAt={offer.expiresAt} onExpire={onExpire} />
                </div>
            ) : null}
        </>
    );
}
