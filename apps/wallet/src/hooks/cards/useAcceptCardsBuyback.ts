import { formatUsdtBaseUnits, usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import { isBuybackOfferExpired } from '@dimensiondev/renaiss/isBuybackOfferExpired';
import type { BuybackOffer, GachaBuybackResponse } from '@dimensiondev/renaiss/types';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FIREFLY_API_ERROR_CODES } from '#/constants/error.js';
import { notifyCardsWalletChanged } from '#/helpers/cards/notifyCardsWalletChanged.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getErrorMessage } from '#/helpers/getErrorMessage.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { getBuybackOffers, submitBuyback } from '#/providers/renaiss/renaissApi.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';

/** The backend only scans the first 20 offers of the hosted EOA when it settles a buyback. */
const FRESH_OFFERS_LIMIT = 20;

/** Upstream reasons of an offer that can no longer be accepted. */
const EXPIRED_OFFER_UPSTREAM_CODES = new Set(['MATCHING_ASK_NOT_FOUND', 'ACTIVE_ASK_NOT_FOUND']);

/** The offer moved to another price tier since it was shown; the user must see the new price first. */
class BuybackOfferChangedError extends Error {
    override name = 'BuybackOfferChangedError';
}

class BuybackOfferExpiredError extends Error {
    override name = 'BuybackOfferExpiredError';
}

function isOfferExpiredError(error: unknown) {
    if (error instanceof BuybackOfferExpiredError) return true;
    return (
        error instanceof RenaissApiError && !!error.upstreamCode && EXPIRED_OFFER_UPSTREAM_CODES.has(error.upstreamCode)
    );
}

/**
 * The freshest authorization of an offer: the backend only settles offers among the account's first 20,
 * so they are re-read right before submitting. Throws `BuybackOfferExpiredError` when the offer
 * expired or is no longer listed.
 */
async function readFreshOffer(safe: string, offer: BuybackOffer) {
    if (isBuybackOfferExpired(offer)) throw new BuybackOfferExpiredError();
    const key = getBuybackOfferKey(offer);
    const { offers } = await getBuybackOffers(safe, { limit: FRESH_OFFERS_LIMIT, offset: 0 });
    const fresh = offers.find((item) => getBuybackOfferKey(item) === key);
    if (!fresh || isBuybackOfferExpired(fresh)) throw new BuybackOfferExpiredError();
    if (fresh.buybackAmountInUsdt !== offer.buybackAmountInUsdt) throw new BuybackOfferChangedError();
    return fresh;
}

/**
 * Accepts the instant buyback of an offer: re-reads the first 20 offers for the freshest
 * authorization, checks the expiry, submits inside `withPinCodeCheck` (the payment PIN, when the
 * user has one), then toasts `Sold for $X` and notifies (which refreshes every Cards query). Errors are toasted here. Resolves the response, or `null` when nothing was
 * sold. One accept runs at a time; `acceptingKey` is the offer key in flight.
 */
export function useAcceptCardsBuyback() {
    const queryClient = useQueryClient();
    const { accountAddress } = useRenaissAccount();
    const [acceptingKey, setAcceptingKey] = useState<string | null>(null);
    const busyRef = useRef(false);

    const accept = useCallback(
        async (offer: BuybackOffer): Promise<GachaBuybackResponse | null> => {
            if (busyRef.current || !accountAddress) return null;
            busyRef.current = true;
            setAcceptingKey(getBuybackOfferKey(offer));
            captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_BUYBACK_ACCEPT_CLICK, { token_id: offer.tokenId });

            try {
                if (isBuybackOfferExpired(offer)) throw new BuybackOfferExpiredError();
                const result = await withPinCodeCheck(async (privyCodeHash) => {
                    // Read the offer again once the PIN is in hand, right before submitting: the prompt
                    // can outlast a price tier, and the backend only settles the tier it currently lists.
                    const fresh = await readFreshOffer(accountAddress, offer);
                    return submitBuyback(
                        { cardPackId: fresh.packId, buybackAuth: fresh.buybackAuthorization },
                        privyCodeHash,
                    );
                });
                const amount = formatUsdtBaseUnits(result.totalAmountInUsdt);
                enqueueSuccessMessage(t`Sold for ${amount}`);
                captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_BUYBACK_ACCEPT_SUCCESS, {
                    token_id: offer.tokenId,
                    amount_usd: usdtBaseUnitsToUsd(result.totalAmountInUsdt)?.toFixed(2),
                });
                notifyCardsWalletChanged({ kind: 'buyback', hash: result.txHash });
                return result;
            } catch (error) {
                // A cancelled PIN prompt sells nothing and needs no toast.
                if (error instanceof UserRejectionError) return null;
                if (isOfferExpiredError(error)) {
                    enqueueErrorMessage(t`Buy back offer has expired.`);
                    void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.offers(accountAddress) });
                } else if (
                    error instanceof BuybackOfferChangedError ||
                    (error instanceof RenaissApiError && error.code === FIREFLY_API_ERROR_CODES.InvalidParameter)
                ) {
                    // 1001 from the submit: the backend lists another tier (or none) by now.
                    enqueueErrorMessage(t`The buyback price has changed. Please check the new offer.`);
                    void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.offers(accountAddress) });
                } else {
                    enqueueErrorMessage(getErrorMessage(error));
                }
                return null;
            } finally {
                busyRef.current = false;
                setAcceptingKey(null);
            }
        },
        [queryClient, accountAddress],
    );

    return { accept, acceptingKey };
}
