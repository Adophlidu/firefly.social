import type { Address } from 'viem';

import type { FeeValue } from '#/components/FeeRow.js';
import type { CardsTransferToken } from '#/helpers/transfer/cardsTransfer.js';
import type { RememberedTransferToken } from '#/helpers/transfer/defaultToken.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import type { TransferReceive } from '#/helpers/transfer/resolveHubReceive.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import type { TransferAnchor } from '#/helpers/transfer/transferSearch.js';
import type { PolymarketWithdrawTarget } from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import type { SwapToken } from '#/providers/swap/types.js';

/** Token view shared by all the from-accounts. */
export interface TransferFromToken {
    key: string;
    symbol: string;
    name?: string;
    logoUrl?: string;
    chainId: number;
    /** Tokens-account legs execute with this. */
    swapToken?: SwapToken;
    /** Predictions-account legs withdraw this whitelisted token. */
    polymarketTarget?: PolymarketWithdrawTarget;
}

/** What one account contributes to the Transfer form; the From fields are read only for the From side. */
export interface TransferAccountView {
    token: TransferFromToken | null;
    isTokenLoading: boolean;
    isAvailableLoading: boolean;
    availableUsd: number | null;
    /**
     * Read only for the To side: the account's spendable balance for the To caption (Cards: the cash,
     * not the card value). Left out, the page shows the account's portfolio value.
     */
    balanceUsd?: number | null;
    /**
     * USD the From account pays on top of the amount, so Max and the balance check keep it back.
     * Fees taken out of the amount (`sendFeeUsd`, or out of what arrives) are not part of it. Known
     * without a quote, so Max is the same on every press.
     */
    reserveUsd: number;
    /**
     * The same reserve in the From token's units, for an account whose amount is typed in token
     * units: Max and the balance check then stay in those units, without a USD round trip.
     */
    reserveTokenAmount?: string;
    /**
     * USD the From account takes out of the typed amount before it sends (the perps transfer gas):
     * the amount is what leaves the account, so the minimum and the estimate of what arrives move by it.
     */
    sendFeeUsd?: number;
    fee: FeeValue;
    /**
     * Read only for the From side: what the To account receives through this account. Left out, the
     * page shows the typed amount's USD value and the minimum is checked against it.
     */
    sourceReceive?: TransferReceive;
    /** The current pair cannot run because of this account, on either side (geoblock, missing token). */
    routeUnavailable: boolean;
    /** Opens the token picker: the wallet's tokens for the Tokens account, the withdraw whitelist for Predictions. */
    pickToken?: () => void;
    /**
     * The From token as `/transfer` search params, carried when only the To side changes (FW-8230):
     * only the Tokens account re-resolves its default per pair, so only it sets them.
     */
    tokenSearch?: { address?: string; chainId?: number };
    /**
     * Read only for the To side: what this account receives on the current pair, previewed by the
     * destination itself (the Cards deposit quote). The From account's `sourceReceive` overrides it.
     */
    receive?: TransferReceive;
}

export interface TransferViewContext {
    pair: TransferPair;
    /** The token picked in `/swap/select-token`, echoed back in the search params. */
    picked: { address?: string; chainId?: number };
    /** The last token transferred on this pair. */
    rememberedToken: RememberedTransferToken | null | undefined;
    /** The typed amount. */
    amount: string;
    /** The typed amount, debounced for the fee previews. */
    debouncedAmount: string;
    proxyAddress?: Address;
    /** The account the page keeps on one side; echoed through the token picker. */
    anchor?: TransferAnchor;
    /** The Renaiss USDT the Cards account holds, on a pair with Cards; null outside one. */
    legToken: { token: CardsTransferToken | null; isLoading: boolean };
}

export interface TransferExecutionContext {
    pair: TransferPair;
    /**
     * Amount as typed: token units for tokens-account legs (token-amount input
     * mode), USD for predictions/perps legs.
     */
    amount: string;
    /** Token the tokens account spends; unused by predictions/perps legs. */
    fromToken: SwapToken | null;
    /** Whitelist target the predictions account withdraws; unused otherwise. */
    polymarketTarget: PolymarketWithdrawTarget | null;
    proxyAddress?: Address;
}

export interface TransferLegsContext extends TransferExecutionContext {
    /** The caller's toast; a leg closes it only when it fails, right before it reports why. */
    toastId: string;
    /** Each leg reports what it is waiting on; the Transfer executor shows it on the toast (Send keeps its own). */
    onProgress?: TransferProgressReporter;
}
