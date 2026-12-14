import type {
    BuybackAuthorization,
    BuybackOffer,
    BuybackOffersResponse,
    CardPack,
    CardPacksResponse,
    GachaBuybackResponse,
    RenaissAccount,
    RenaissActivitiesResponse,
    RenaissCardDetail,
    RenaissDepositPrepareRequest,
    RenaissDepositPrepareResponse,
    RenaissOwnedCard,
    RenaissOwnedCardsResponse,
    RenaissTransferStatusResponse,
    RenaissWalletFunding,
    RenaissWithdrawPrepareResponse,
    RenaissWithdrawRequest,
    RenaissWithdrawResponse,
    RenaissWithdrawSession,
    RenaissWithdrawSubmitRequest,
} from '@dimensiondev/renaiss/types';

import { renaissGet, renaissPost } from '#/providers/renaiss/renaissEndpoint.js';

interface OffsetPage {
    limit?: number;
    offset?: number;
}

/** The signed-in account's Renaiss account (JWT). Only `ready === true` is usable. */
export function getRenaissAccount(signal?: AbortSignal) {
    return renaissGet<RenaissAccount>('account', undefined, { auth: true, signal });
}

/**
 * Creates (or completes) the hosted account: answers at once with `status: 'pending'` while the
 * backend signs in the hosted EOA and approves the contracts, `ready` once done; idempotent (a call
 * resumes an unfinished setup). Needs the payment PIN hash when the account has a PIN.
 */
export function createRenaissAccount(privyCodeHash?: string) {
    return renaissPost<RenaissAccount>('createAccount', withPrivyCodeHash(privyCodeHash));
}

/** Cash balance, deposit address and chain of the account (by its hosted EOA or the Privy address). */
export function getRenaissFunding(account: string) {
    return renaissGet<RenaissWalletFunding>('wallet/funding', { walletAddress: account });
}

/** Cards the hosted EOA holds; cards still in their buyback window come from `getBuybackOffers`. */
export async function getRenaissOwnedCards(safe: string, { limit, offset }: OffsetPage = {}) {
    const response = await renaissGet<RenaissOwnedCardsResponse | null>('users/:safe/cards', { safe, limit, offset });
    const cards: RenaissOwnedCard[] = response?.collection ?? response?.cards ?? response?.items ?? [];
    return { cards, pagination: response?.pagination };
}

/** Cards still inside their buyback window; the list comes back under `offers` (older: `items`). */
export async function getBuybackOffers(safe: string, { limit, offset }: OffsetPage = {}) {
    const response = await renaissGet<BuybackOffersResponse | null>('gacha/buyback/offers', {
        walletAddress: safe,
        limit,
        offset,
    });
    const offers: BuybackOffer[] = response?.offers ?? response?.items ?? [];
    return { offers, pagination: response?.pagination };
}

/** A card's detail (public): the collectible, without the activities or the verbose price. */
export function getRenaissCard(tokenId: string) {
    return renaissGet<RenaissCardDetail>('cards/:tokenId', { tokenId });
}

/**
 * A hosted EOA submission's payment PIN: the MD5 `privy_code_hash` (see `withPinCodeCheck`), sent only
 * when defined. Users with a payment PIN get 2653 without it, 2652 with a wrong one.
 */
function withPrivyCodeHash(privyCodeHash: string | undefined) {
    return privyCodeHash ? { privy_code_hash: privyCodeHash } : {};
}

/**
 * Accepts an instant buyback (`cardPackId` = `offer.packId`); the backend only scans the first 20
 * offers. Run it inside `withPinCodeCheck` and pass its hash.
 */
export function submitBuyback(
    { cardPackId, buybackAuth }: { cardPackId: string; buybackAuth: BuybackAuthorization },
    privyCodeHash?: string,
) {
    return renaissPost<GachaBuybackResponse>('gacha/buyback', {
        cardPackId,
        buybackAuth,
        ...withPrivyCodeHash(privyCodeHash),
    });
}

/**
 * The user's own activities, cursor-paginated, newest first; the backend caps `limit` at 50. With
 * `includeFunding` (JWT, own hosted EOA only) the feed also carries the deposits and withdrawals,
 * and the cursor (`ract1.…`) expires after 15 minutes: an expired one answers 400.
 */
export function getRenaissActivities(safe: string, { limit, cursor }: { limit?: number; cursor?: string | null } = {}) {
    return renaissGet<RenaissActivitiesResponse>(
        'users/:safe/activities',
        {
            safe,
            filter: 'all',
            includeFunding: true,
            limit: limit ? Math.min(limit, 50) : undefined,
            cursor,
        },
        { auth: true },
    );
}

/** Every pack of the network (public), any stage; the History names a Gacha row's pack by its on-chain id. */
export async function getRenaissCardPacks() {
    const response = await renaissGet<CardPacksResponse | null>('gacha/packs', { limit: 100 });
    const cardPacks: CardPack[] = response?.cardPacks ?? [];
    return cardPacks;
}

/** The unsigned transaction(s) that move USDT from `fromAddress` into the hosted EOA. */
export function prepareRenaissDeposit(request: RenaissDepositPrepareRequest) {
    return renaissPost<RenaissDepositPrepareResponse>('wallet/deposit/prepare', { ...request });
}

export function getRenaissDepositStatus(hash: string, chainId?: number) {
    return renaissGet<RenaissTransferStatusResponse>('wallet/deposit/status', { hash, chainId });
}

/**
 * Starts a withdrawal: the backend funds the hosted EOA with gas, approves and broadcasts in the
 * background and answers with a session; poll `getRenaissWithdrawSession` for the hash, then
 * `getRenaissWithdrawStatus`. Run it inside `withPinCodeCheck` and pass its hash. A retry of the
 * same withdrawal must reuse its `idempotencyKey`.
 */
export function submitRenaissWithdraw(request: RenaissWithdrawSubmitRequest, privyCodeHash?: string) {
    return renaissPost<RenaissWithdrawResponse>('wallet/withdraw', { ...request, ...withPrivyCodeHash(privyCodeHash) });
}

/** The signed-in account's withdrawal session (`hash` once the transfer is broadcast). */
export function getRenaissWithdrawSession(sessionId: string) {
    return renaissGet<RenaissWithdrawSession>('wallet/withdraw/sessions/:sessionId', { sessionId }, { auth: true });
}

/** The same body as `submitRenaissWithdraw`, quoted but never executed: the fee and receive preview. */
export function prepareRenaissWithdraw(request: RenaissWithdrawRequest) {
    return renaissPost<RenaissWithdrawPrepareResponse>('wallet/withdraw/prepare', { ...request });
}

export function getRenaissWithdrawStatus(hash: string, chainId?: number) {
    return renaissGet<RenaissTransferStatusResponse>('wallet/withdraw/status', { hash, chainId });
}
