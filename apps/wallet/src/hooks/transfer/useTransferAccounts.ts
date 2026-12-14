import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { useAtomValue } from 'jotai';
import type { Address } from 'viem';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import type { TransferAnchor } from '#/helpers/transfer/transferSearch.js';
import type { TransferAccountView, TransferLegsContext, TransferViewContext } from '#/hooks/transfer/accounts/types.js';
import {
    useCardsDepositPreview,
    useCardsTransferLegs,
    useCardsTransferToken,
    useCardsTransferView,
} from '#/hooks/transfer/accounts/useCardsTransferAccount.js';
import { usePerpsTransferLegs, usePerpsTransferView } from '#/hooks/transfer/accounts/usePerpsTransferAccount.js';
import {
    usePredictionsTransferLegs,
    usePredictionsTransferView,
} from '#/hooks/transfer/accounts/usePredictionsTransferAccount.js';
import { useTokensTransferView } from '#/hooks/transfer/accounts/useTokensTransferAccount.js';
import { transferTokenAtom } from '#/store/transfer/transferSettings.js';

/** The hub has no primitives of its own: every leg runs on the other account's. */
const TOKENS_TRANSFER_LEGS: TransferAccountLegs = { isPending: false };

/**
 * The form side of every Transfer account. The hooks are called one by one (a `.map()` over hooks
 * breaks the rules of hooks); `satisfies` fails until a new account is wired in here. A destination
 * that previews what it receives reads the From view's token, so its preview runs after the views;
 * the Cards deposit quote also prices the Relay route the Tokens side pays for.
 */
export function useTransferAccountViews({
    pair,
    picked,
    amount,
    proxyAddress,
    anchor,
}: {
    pair: TransferPair;
    picked: TransferViewContext['picked'];
    amount: string;
    proxyAddress?: Address;
    anchor?: TransferAnchor;
}): Record<PortfolioAccount, TransferAccountView> {
    const context: TransferViewContext = {
        pair,
        picked,
        rememberedToken: useAtomValue(transferTokenAtom(pair.from, pair.to)),
        amount,
        debouncedAmount: useDebouncedValue(amount, 300),
        proxyAddress,
        anchor,
        legToken: useCardsTransferToken(pair),
    };
    const views = {
        tokens: useTokensTransferView(context),
        predictions: usePredictionsTransferView(context),
        perps: usePerpsTransferView(context),
        cards: useCardsTransferView(context),
    } satisfies Record<PortfolioAccount, TransferAccountView>;

    const sourceToken = views[pair.from].token?.swapToken;
    const cardsDeposit = useCardsDepositPreview({
        pair,
        amount,
        debouncedAmount: context.debouncedAmount,
        sourceToken,
        legToken: context.legToken,
    });
    return {
        ...views,
        // A Tokens → Cards leg is previewed by the Cards deposit quote, not by the hub's own estimate.
        tokens: cardsDeposit
            ? { ...views.tokens, ...(cardsDeposit.fee ? { fee: cardsDeposit.fee } : {}), sourceReceive: undefined }
            : views.tokens,
        cards: { ...views.cards, receive: cardsDeposit?.receive },
    };
}

/** The execution side of every Transfer account; mounted on every render, like the fund hooks were. */
export function useTransferAccountLegs(context: TransferLegsContext): Record<PortfolioAccount, TransferAccountLegs> {
    return {
        tokens: TOKENS_TRANSFER_LEGS,
        predictions: usePredictionsTransferLegs(context),
        perps: usePerpsTransferLegs(context),
        cards: useCardsTransferLegs(context),
    } satisfies Record<PortfolioAccount, TransferAccountLegs>;
}
