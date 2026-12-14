import { getBuybackOfferKey } from '@dimensiondev/renaiss/getBuybackOfferKey';
import { isBuybackOfferExpired } from '@dimensiondev/renaiss/isBuybackOfferExpired';
import type { BuybackOffer, GachaBuybackResponse } from '@dimensiondev/renaiss/types';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import {
    getRenaissErrorMessage,
    isBuybackOfferExpiredError,
    isInvalidParameterError,
} from '#/helpers/cards/getRenaissErrorMessage.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getBuybackOffers } from '#/providers/firefly/cards/getBuybackOffers.js';
import { submitBuyback } from '#/providers/firefly/cards/submitBuyback.js';
import { withWalletPinCode } from '#/providers/firefly/cards/withWalletPinCode.js';
import { captureCardsEvent } from '#/providers/telemetry/captureCardsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** The backend only scans the first 20 offers of the hosted EOA when it settles a buyback. */
const FRESH_OFFERS_LIMIT = 20;

/** The offer moved to another price tier since it was shown; the user must see the new price first. */
class BuybackOfferChangedError extends Error {
    override name = 'BuybackOfferChangedError';
}

class BuybackOfferExpiredError extends Error {
    override name = 'BuybackOfferExpiredError';
}

export interface AcceptBuybackOptions {
    onSuccess?: (result: GachaBuybackResponse) => void;
}

/**
 * Accepts the instant buyback of an offer: re-reads the first 20 offers for the freshest
 * authorization, checks the expiry, submits with the wallet's payment PIN hash when the user has
 * one (`withWalletPinCode`), refreshes the Cards queries and reports errors as toasts. Resolves
 * the response, or `null` when nothing was sold (a closed PIN prompt included).
 */
export function useAcceptBuyback({ accountAddress }: { accountAddress: string | null | undefined }) {
    const queryClient = useQueryClient();
    const [acceptingKey, setAcceptingKey] = useState<string | null>(null);
    const [error, setError] = useState<unknown>(null);
    const busyRef = useRef(false);

    const accept = useCallback(
        async (offer: BuybackOffer, options?: AcceptBuybackOptions): Promise<GachaBuybackResponse | null> => {
            if (busyRef.current || !accountAddress) return null;
            busyRef.current = true;
            const key = getBuybackOfferKey(offer);
            setAcceptingKey(key);
            setError(null);

            const invalidate = (names: Array<'offers' | 'myCards' | 'funding' | 'activities'>) => {
                for (const name of names) {
                    void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS[name](accountAddress) });
                }
            };

            try {
                if (isBuybackOfferExpired(offer)) throw new BuybackOfferExpiredError();

                const result = await withWalletPinCode(async (privyCodeHash) => {
                    // Read the offer again once the PIN is in hand, right before submitting: the prompt
                    // can outlast a price tier, and the backend only settles the tier it currently lists.
                    const { offers } = await getBuybackOffers(accountAddress, { limit: FRESH_OFFERS_LIMIT, offset: 0 });
                    const fresh = offers.find((item) => getBuybackOfferKey(item) === key);
                    if (!fresh || isBuybackOfferExpired(fresh)) throw new BuybackOfferExpiredError();
                    if (fresh.buybackAmountInUsdt !== offer.buybackAmountInUsdt) throw new BuybackOfferChangedError();
                    return submitBuyback(
                        { cardPackId: fresh.packId, buybackAuth: fresh.buybackAuthorization },
                        privyCodeHash,
                    );
                });
                captureCardsEvent(EventId.CARDS_BUYBACK_ACCEPT, { token_id: offer.tokenId });
                invalidate(['offers', 'myCards', 'funding', 'activities']);
                options?.onSuccess?.(result);
                return result;
            } catch (caught) {
                // The user closed the PIN prompt: nothing was sent, and there is nothing to report.
                if (caught instanceof UserRejectionError) return null;
                setError(caught);
                const expired = caught instanceof BuybackOfferExpiredError || isBuybackOfferExpiredError(caught);
                if (expired) {
                    enqueueErrorMessage(t`Buy back offer has expired.`, { error: caught, noReport: true });
                    invalidate(['offers']);
                } else if (caught instanceof BuybackOfferChangedError || isInvalidParameterError(caught)) {
                    // 1001 from the submit: the backend lists another tier (or none) by now.
                    enqueueErrorMessage(t`The buyback price has changed. Please check the new offer.`, {
                        error: caught,
                        noReport: true,
                    });
                    invalidate(['offers']);
                } else {
                    enqueueErrorMessage(getRenaissErrorMessage(caught), { error: caught });
                }
                return null;
            } finally {
                busyRef.current = false;
                setAcceptingKey(null);
            }
        },
        [queryClient, accountAddress],
    );

    return { accept, acceptingKey, error };
}
