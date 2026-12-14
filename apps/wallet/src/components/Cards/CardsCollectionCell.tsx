import { RENAISS_GRADIENT } from '@dimensiondev/renaiss/constants';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getBuybackOfferTierKey } from '@dimensiondev/renaiss/getBuybackOfferTierKey';
import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import { getCommunityOfferRate } from '@dimensiondev/renaiss/getCommunityOfferRate';
import { isBuybackOfferExpired } from '@dimensiondev/renaiss/isBuybackOfferExpired';
import type { BuybackOffer, CollectionItem } from '@dimensiondev/renaiss/types';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useState } from 'react';

import { CardsBbbvInfo } from '#/components/Cards/CardsBbbvInfo.js';
import { CardsBuybackCountdown } from '#/components/Cards/CardsBuybackCountdown.js';
import { CardsCardImage } from '#/components/Cards/CardsCardImage.js';
import { CARDS_ACCEPT_BUTTON_CLASS_NAME, CARDS_BBBV_PILL_CLASS_NAME } from '#/components/Cards/cardsStyles.js';
import { CardsTierTag } from '#/components/Cards/CardsTierTag.js';
import { refreshBuybackOffers } from '#/helpers/cards/refreshBuybackOffers.js';

interface Props {
    item: CollectionItem;
    /** Accepts the item's live offer; without it the cell shows the offer but no button. */
    onAccept?: (offer: BuybackOffer) => void;
    /** This cell's offer is being accepted: the button spins. */
    accepting?: boolean;
    /** Another accept is in flight: the button is disabled. */
    acceptDisabled?: boolean;
    /** Opens the card (Card Detail in the main window). */
    onOpen?: (tokenId: string) => void;
    /** The card detail is still loading (v2 offers carry no name or image): image and name pulse. */
    detailLoading?: boolean;
    className?: string;
}

/**
 * A card of the Cards collection (Figma 1177:10555): the slab on the left, then the tier, series and
 * name, and either the live buyback offer with `Accept for $X` and its countdown or only the BBBV
 * pill. The whole cell opens the card; the buttons sit above that stretched button.
 */
export const CardsCollectionCell = memo(function CardsCollectionCell({
    item,
    onAccept,
    accepting = false,
    acceptDisabled = false,
    onOpen,
    detailLoading = false,
    className,
}: Props) {
    const { card, offer } = item;
    // An offer that runs out while on screen falls back to the BBBV pill without a reload.
    const [expiredOfferKey, setExpiredOfferKey] = useState<string | null>(null);
    const offerKey = offer ? getBuybackOfferTierKey(offer) : null;
    const activeOffer = offer && expiredOfferKey !== offerKey && !isBuybackOfferExpired(offer) ? offer : null;
    // The tier ran out: hide it and ask for the next one (the backend serves the current tier).
    const onExpire = useCallback(() => {
        setExpiredOfferKey(offerKey);
        refreshBuybackOffers();
    }, [offerKey]);

    const name = card.name || t`Unknown card`;
    // The design's two lines: the series above the short card name (`#90 Starly`).
    const { series, title } = splitCardName(name, card.setName);
    const bbbv = card.buybackBaseValueInUsd ?? activeOffer?.buybackBaseValueInUsd ?? null;
    const value = formatUsdCents(bbbv);

    return (
        <article
            className={cn(
                // `isolate` keeps the controls' `z-10` inside the cell, so they never paint over (and take
                // the taps of) the sticky tab bars the list scrolls under.
                'relative isolate flex h-[254px] w-full overflow-hidden rounded-2xl has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ui-v2-text-accent',
                className,
            )}
        >
            {onOpen ? (
                <button
                    type="button"
                    aria-label={name}
                    className="absolute inset-0 z-0 rounded-2xl outline-none"
                    onClick={() => onOpen(card.tokenId)}
                />
            ) : null}

            <CardsCardImage
                src={card.frontImageUrl}
                alt={name}
                className={cn(
                    'pointer-events-none h-full w-[140px] rounded-l-2xl',
                    detailLoading ? 'animate-pulse' : null,
                )}
            />

            <div className="pointer-events-none flex min-w-0 flex-1 flex-col justify-between gap-2 rounded-r-2xl bg-ui-v2-surface-base p-2">
                <div className="flex flex-col gap-3">
                    <CardsTierTag tier={card.tier} />
                    <div className="flex flex-col gap-1 font-medium">
                        {series ? (
                            <p className="line-clamp-2 break-words text-xs leading-4 text-ui-v2-text-tertiary">
                                {series}
                            </p>
                        ) : null}
                        {detailLoading && !card.name ? (
                            <div
                                className="h-3 w-3/4 animate-pulse rounded bg-ui-v2-surface-elevated"
                                data-testid="card-name-loading"
                            />
                        ) : (
                            <p className="line-clamp-2 break-words text-[10px] leading-3 text-ui-v2-text-primary">
                                {title}
                            </p>
                        )}
                    </div>
                    {activeOffer ? (
                        <OfferBox offer={activeOffer} bbbv={bbbv} />
                    ) : (
                        <span
                            className={cn(
                                'pointer-events-auto relative z-10 inline-flex h-[26px] items-center gap-1 self-start whitespace-nowrap rounded-full px-3 text-xs font-semibold leading-4 text-ui-v2-text-tertiary',
                                CARDS_BBBV_PILL_CLASS_NAME,
                            )}
                        >
                            <Trans>
                                BBBV <span className="font-mono text-ui-v2-text-primary">{value}</span>
                            </Trans>
                            <CardsBbbvInfo />
                        </span>
                    )}
                </div>

                {activeOffer && onAccept ? (
                    <AcceptFooter
                        offer={activeOffer}
                        onAccept={onAccept}
                        accepting={accepting}
                        disabled={acceptDisabled}
                        onExpire={onExpire}
                    />
                ) : null}
            </div>
        </article>
    );
});

function OfferBox({ offer, bbbv }: { offer: BuybackOffer; bbbv: string | null }) {
    // Without a BBBV the rate is unknown: the line is left out rather than guessed (BBBV reads `$--`).
    const rate = getCommunityOfferRate({ buybackAmountInUsdt: offer.buybackAmountInUsdt, buybackBaseValueInUsd: bbbv });
    const percent = rate === null ? null : `${Math.round(rate * 100)}%`;
    const instantPrice = formatUsdtBaseUnits(offer.buybackAmountInUsdt);
    const bbbvText = formatUsdCents(bbbv);
    // Two four-digit amounts with cents (`$1,434.87`) do not fit side by side at the 383 px sheet.
    const valueClassName = cn(
        'min-w-0 max-w-full truncate font-mono font-semibold',
        instantPrice.length >= 8 || bbbvText.length >= 8 ? 'text-[13px] leading-5' : 'text-base leading-5',
    );

    return (
        <div
            className="flex flex-col gap-1 rounded-lg px-2 py-1.5 text-ui-v2-text-primary"
            style={{ backgroundImage: RENAISS_GRADIENT }}
        >
            {percent ? (
                <p className="text-xs font-medium leading-4">
                    <Trans>{percent} Community Offer</Trans>
                </p>
            ) : null}
            <div className="flex min-w-0 items-center justify-center p-2">
                <div className="flex min-w-0 flex-1 flex-col items-center">
                    <span className="whitespace-nowrap text-[11px] font-semibold leading-[14px] text-ui-v2-text-secondary">
                        <Trans>Instant Price</Trans>
                    </span>
                    <span className={valueClassName} title={instantPrice}>
                        {instantPrice}
                    </span>
                </div>
                <span
                    aria-hidden
                    className="shrink-0 px-0.5 text-[11.5px] font-medium leading-4 text-ui-v2-text-secondary"
                >
                    /
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-center">
                    <span className="flex items-center gap-0.5 text-[11px] font-semibold leading-[14px] text-ui-v2-text-secondary">
                        <Trans>BBBV</Trans>
                        <CardsBbbvInfo />
                    </span>
                    <span className={valueClassName} title={bbbvText}>
                        {bbbvText}
                    </span>
                </div>
            </div>
        </div>
    );
}

interface AcceptFooterProps {
    offer: BuybackOffer;
    onAccept: (offer: BuybackOffer) => void;
    accepting: boolean;
    disabled: boolean;
    onExpire: () => void;
}

function AcceptFooter({ offer, onAccept, accepting, disabled, onExpire }: AcceptFooterProps) {
    const instantPrice = formatUsdtBaseUnits(offer.buybackAmountInUsdt);

    return (
        <div className="pointer-events-auto relative z-10 flex flex-col items-center gap-1">
            <ClickableButton
                aria-label={t`Accept buyback for ${instantPrice}`}
                loading={accepting}
                loadingSize="sm"
                disabled={disabled}
                className={cn(
                    'h-10 w-full rounded-full px-6 text-sm font-medium leading-5 transition-opacity hover:opacity-90',
                    CARDS_ACCEPT_BUTTON_CLASS_NAME,
                )}
                onClick={() => onAccept(offer)}
            >
                <Trans>Accept for {instantPrice}</Trans>
            </ClickableButton>
            <CardsBuybackCountdown expiresAt={offer.expiresAt} onExpire={onExpire} />
        </div>
    );
}
