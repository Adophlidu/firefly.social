'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { RENAISS_GRADIENT } from '@dimensiondev/renaiss/constants';
import { formatUsd, formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { formatUsdtBaseUnits, usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import { getCommunityOfferRate } from '@dimensiondev/renaiss/getCommunityOfferRate';
import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import type { BuybackOffer, GachaBuybackResponse, GachaPullDraw } from '@dimensiondev/renaiss/types';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { DialogTitle } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { capitalize } from 'lodash-es';
import { type CSSProperties, type Ref, useEffect, useRef, useState } from 'react';

import {
    GACHA_PRIMARY_BUTTON_CLASS,
    GACHA_SECONDARY_BUTTON_CLASS,
    GachaCardNames,
    GachaCardShowcase,
} from '#/components/Cards/Gacha/GachaCardShowcase.js';
import { BbbvInfoIcon } from '#/components/Cards/shared/BbbvInfoIcon.js';
import { openAndWaitForCloseGachaBuybackSuccessModal } from '#/controllers/openGachaBuybackSuccessModal.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useAcceptBuyback } from '#/hooks/cards/useAcceptBuyback.js';
import { useBuybackOffers } from '#/hooks/cards/useBuybackOffers.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type {
    GachaResultModalCloseResult,
    GachaResultModalOpenProps,
    GachaResultModalRefType,
} from '#/modals/GachaResultModal/refs.js';

/** The offer of a draw, matched by `checkoutId`, then `settlementId`, then `tokenId`. */
function findOfferForDraw(offers: BuybackOffer[], draw: GachaPullDraw): BuybackOffer | null {
    return (
        (draw.checkoutId && offers.find((offer) => offer.checkoutId === draw.checkoutId)) ||
        (draw.settlementId && offers.find((offer) => offer.settlementId === draw.settlementId)) ||
        (draw.tokenId && offers.find((offer) => offer.tokenId === draw.tokenId)) ||
        null
    );
}

/**
 * The offer of a fresh draw can lag the pull stream (the token is released asynchronously), so the
 * offers are re-read this often while a draw has none …
 */
export const GACHA_OFFER_POLL_INTERVAL = 4_000;
/** … for at most this long; after that a draw without an offer shows only Done. */
export const GACHA_OFFER_POLL_TIMEOUT = 90_000;

function getDrawKey(draw: GachaPullDraw, index: number) {
    return draw.checkoutId ?? draw.settlementId ?? draw.tokenId ?? String(index);
}

/** Solid tier colors tint the text; gradients (Legendary) are clipped to it. */
function getTierTextStyle(tier: string): CSSProperties {
    const { background } = getTierColor(tier);
    if (!background.includes('gradient')) return { color: background };
    return { backgroundImage: background, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
}

function TierHeadline({ tier }: { tier: string | null }) {
    const normalized = normalizeTier(tier);
    if (!normalized) return <Trans>You got a new card!</Trans>;

    const style = getTierTextStyle(normalized);
    if (normalized.length === 1) {
        return (
            <Trans>
                You got a{' '}
                <span className="font-semibold" style={style}>
                    Tier {normalized} Card!
                </span>
            </Trans>
        );
    }
    const name = capitalize(normalized);
    return (
        <Trans>
            You got a{' '}
            <span className="font-semibold" style={style}>
                {name} Card!
            </span>
        </Trans>
    );
}

function OfferPanel({ offer }: { offer: BuybackOffer }) {
    // The v2 offers carry no base value: without one the rate is unknown, so the line is left out
    // (the cells do the same) instead of claiming the default rate.
    const rate = getCommunityOfferRate(offer);
    const percent = rate === null ? null : `${Math.round(rate * 100)}%`;

    return (
        <div className="flex w-full flex-col rounded-xl px-2 py-3" style={{ backgroundImage: RENAISS_GRADIENT }}>
            {percent === null ? null : (
                <p className="text-center text-sm font-medium leading-5 text-main">
                    <Trans>{percent} Community Offer</Trans>
                </p>
            )}
            <div className="flex items-center justify-center p-2">
                <div className="flex flex-1 flex-col items-center">
                    <p className="text-[11px] font-semibold leading-[14px] text-second">
                        <Trans>Instant Price</Trans>
                    </p>
                    <p className="font-mono text-xl font-semibold tabular-nums leading-7 text-main">
                        {formatUsdtBaseUnits(offer.buybackAmountInUsdt)}
                    </p>
                </div>
                <p className="text-xs text-second" aria-hidden>
                    /
                </p>
                <div className="flex flex-1 flex-col items-center">
                    <p className="flex items-center gap-0.5 text-[11px] font-semibold leading-[14px] text-second">
                        <Trans>BBBV</Trans>
                        <BbbvInfoIcon size={12} />
                    </p>
                    <p className="font-mono text-xl font-semibold tabular-nums leading-7 text-main">
                        {formatUsdCents(offer.buybackBaseValueInUsd)}
                    </p>
                </div>
            </div>
        </div>
    );
}

interface GachaResultPanelProps extends GachaResultModalOpenProps {
    onClose: (result: GachaResultModalCloseResult) => void;
    /** A single draw was sold: the parent swaps this modal for the success modal. */
    onSold: (draw: GachaPullDraw, response: GachaBuybackResponse) => void;
    onBusyChange: (busy: boolean) => void;
}

function GachaResultPanel({ draws, accountAddress, onClose, onSold, onBusyChange }: GachaResultPanelProps) {
    const { t } = useLingui();
    const offersQuery = useBuybackOffers(accountAddress);
    const { accept, acceptingKey } = useAcceptBuyback({ accountAddress });
    const [index, setIndex] = useState(0);
    const [sold, setSold] = useState<Record<string, string>>({});
    const [pollTimedOut, setPollTimedOut] = useState(false);

    const { offers, refetch } = offersQuery;
    const refetchRef = useRef(refetch);
    useEffect(() => {
        refetchRef.current = refetch;
    });

    const hasUnmatchedDraw = draws.some(
        (item, itemIndex) => !sold[getDrawKey(item, itemIndex)] && !findOfferForDraw(offers, item),
    );
    const polling = !!accountAddress && hasUnmatchedDraw && !pollTimedOut;

    // Stops once every draw has an offer, after the timeout, or when the modal closes (unmount).
    useEffect(() => {
        if (!polling) return;
        const timer = setInterval(() => void refetchRef.current({ cancelRefetch: false }), GACHA_OFFER_POLL_INTERVAL);
        return () => clearInterval(timer);
    }, [polling]);

    useEffect(() => {
        if (!accountAddress) return;
        const timer = setTimeout(() => setPollTimedOut(true), GACHA_OFFER_POLL_TIMEOUT);
        return () => clearTimeout(timer);
    }, [accountAddress]);

    useEffect(() => {
        onBusyChange(acceptingKey !== null);
    }, [acceptingKey, onBusyChange]);

    const draw = draws[Math.min(index, draws.length - 1)];
    if (!draw) return null;

    const key = getDrawKey(draw, index);
    const offer = sold[key] ? null : findOfferForDraw(offers, draw);
    const accepting = !!offer && acceptingKey === getBuybackOfferKey(offer);
    const multiple = draws.length > 1;

    const onAccept = () => {
        if (!offer || acceptingKey) return;
        void accept(offer, {
            onSuccess: (response) => {
                if (!multiple) {
                    onSold(draw, response);
                    return;
                }
                setSold((value) => ({ ...value, [key]: response.totalAmountInUsdt }));
                const amount = formatUsdtBaseUnits(response.totalAmountInUsdt);
                enqueueSuccessMessage(t`You successfully sold the item for ${amount}`);
            },
        });
    };

    const soldAmount = sold[key];
    const amount = soldAmount ? formatUsdtBaseUnits(soldAmount) : null;
    const instantPrice = offer ? formatUsdtBaseUnits(offer.buybackAmountInUsdt) : null;
    const pager = multiple ? (
        <div className="flex items-center justify-center gap-4 text-sm font-medium text-main">
            <button
                type="button"
                aria-label={t`Previous card`}
                className="flex size-8 items-center justify-center rounded-full bg-bg transition-opacity hover:opacity-80 disabled:opacity-40"
                disabled={index === 0}
                onClick={() => setIndex((value) => Math.max(0, value - 1))}
            >
                <ChevronLeftIcon width={16} height={16} />
            </button>
            <span className="min-w-10 text-center tabular-nums" aria-live="polite">
                {index + 1}/{draws.length}
            </span>
            <button
                type="button"
                aria-label={t`Next card`}
                className="flex size-8 items-center justify-center rounded-full bg-bg transition-opacity hover:opacity-80 disabled:opacity-40"
                disabled={index === draws.length - 1}
                onClick={() => setIndex((value) => Math.min(draws.length - 1, value + 1))}
            >
                <ChevronRightIcon width={16} height={16} />
            </button>
        </div>
    ) : null;

    return (
        <GachaCardShowcase
            card={draw}
            onClose={() => onClose({ action: 'done' })}
            pager={pager}
            footer={
                <>
                    <button
                        type="button"
                        className={cn(GACHA_SECONDARY_BUTTON_CLASS, offer ? 'md:w-[255px]' : 'w-full')}
                        disabled={accepting}
                        onClick={() => onClose({ action: 'done' })}
                    >
                        <Trans>Done</Trans>
                    </button>
                    {offer ? (
                        <button
                            type="button"
                            className={cn(GACHA_PRIMARY_BUTTON_CLASS, 'md:flex-1')}
                            disabled={!!acceptingKey}
                            aria-busy={accepting}
                            onClick={onAccept}
                        >
                            {accepting ? <LoadingIcon size={18} /> : null}
                            <Trans>Accept for {instantPrice}</Trans>
                        </button>
                    ) : null}
                </>
            }
        >
            <div className="flex flex-col gap-0.5">
                <DialogTitle className="text-2xl font-semibold leading-8 text-main">
                    <Trans>Congratulations!</Trans>
                </DialogTitle>
                <p className="text-sm font-medium leading-5 text-second">
                    <TierHeadline tier={draw.tier} />
                </p>
            </div>
            <GachaCardNames setName={draw.setName} name={draw.name} />
            {offer ? <OfferPanel offer={offer} /> : null}
            {soldAmount ? (
                <p className="text-sm font-medium leading-5 text-success">
                    <Trans>Sold for {amount}</Trans>
                </p>
            ) : null}
            {!offer && !soldAmount && polling ? (
                <p className="flex items-center gap-2 text-sm font-medium leading-5 text-third" aria-live="polite">
                    <LoadingIcon size={16} />
                    <Trans>Checking buyback offer…</Trans>
                </p>
            ) : null}
        </GachaCardShowcase>
    );
}

interface Props {
    ref: Ref<GachaResultModalRefType>;
}

export function GachaResultModal({ ref }: Props) {
    const [props, setProps] = useState<GachaResultModalOpenProps>();
    const [hidden, setHidden] = useState(false);
    const [busy, setBusy] = useState(false);

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'gacha-result-modal',
        onOpen: (openProps) => {
            setProps(openProps);
            setHidden(false);
            setBusy(false);
        },
        onClose: () => setProps(undefined),
    });

    if (!props) return null;

    const close = (result: GachaResultModalCloseResult) => dispatch?.close(result);

    const onSold = async (draw: GachaPullDraw, response: GachaBuybackResponse) => {
        setHidden(true);
        const { action } = await openAndWaitForCloseGachaBuybackSuccessModal({
            card: draw,
            amountInUsdt: response.totalAmountInUsdt,
            packPriceLabel: formatUsd(usdtBaseUnitsToUsd(props.pack.priceInUsdt)?.times(props.quantity)),
        });
        close({ action });
    };

    return (
        <Modal
            open={hidden ? false : open}
            disableDialogClose={busy}
            disableBackdropClose={busy}
            onClose={() => close({ action: 'done' })}
        >
            <GachaResultPanel
                {...props}
                onClose={close}
                onSold={(draw, response) => void onSold(draw, response)}
                onBusyChange={setBusy}
            />
        </Modal>
    );
}
