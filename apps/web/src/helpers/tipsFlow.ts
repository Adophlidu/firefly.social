import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { BigNumber } from 'bignumber.js';

export type TipsFormStep = 'recipient' | 'token' | 'amount';
export type InitialTipsDestination = 'no-wallet' | 'amount';

export enum TipsRoutePath {
    NO_AVAILABLE_WALLET = '/no-available-wallet',
    SELECT_TOKEN = '/select-token',
    SELECT_RECIPIENT = '/select-recipient',
    AMOUNT = '/amount',
    LOADING = '/',
    SUCCESS = '/success',
}

/** The amount form is the hub of the flow: the recipient and token pickers open from it and return to it. */
export function resolveInitialTipsRoute(recipientCount: number): InitialTipsDestination {
    return recipientCount <= 0 ? 'no-wallet' : 'amount';
}

export function tipsPathForStep(step: InitialTipsDestination): TipsRoutePath {
    switch (step) {
        case 'no-wallet':
            return TipsRoutePath.NO_AVAILABLE_WALLET;
        case 'amount':
            return TipsRoutePath.AMOUNT;
    }
}

export function tipsStepFromPath(pathname: string): TipsFormStep | null {
    switch (pathname) {
        case TipsRoutePath.SELECT_RECIPIENT:
            return 'recipient';
        case TipsRoutePath.SELECT_TOKEN:
            return 'token';
        case TipsRoutePath.AMOUNT:
            return 'amount';
        default:
            return null;
    }
}

export function isSameTipToken(
    token: { id: string; chainId: number },
    remembered: { id: string; chainId: number },
): boolean {
    if (token.chainId !== remembered.chainId) return false;
    if (token.id === remembered.id) return true;

    try {
        // viem throws on some checksum mismatches instead of returning false.
        return isSameAddress(token.id, remembered.id);
    } catch {
        return false;
    }
}

interface TipTokenCandidate {
    price?: string | number;
    amount?: number;
    usdValue?: number;
    custom?: boolean;
}

/** The token a tip starts with: the priced holding worth the most, so the USD presets work right away. */
export function pickDefaultTipToken<T extends TipTokenCandidate>(tokens: readonly T[]): T | null {
    let best: T | null = null;
    for (const token of tokens) {
        if (token.custom || !token.amount || !(Number(token.price) > 0)) continue;
        if (!best || (token.usdValue ?? 0) > (best.usdValue ?? 0)) best = token;
    }

    return best;
}

/**
 * The token amount a USD preset stands for, rounded to what the amount field shows so the
 * transfer sends exactly the number on screen.
 */
export function resolveTipPresetAmount(usd: number, price: string | number | undefined, decimals = 18): string {
    const tokenPrice = new BigNumber(price ?? 0);
    if (!tokenPrice.isFinite() || tokenPrice.lte(0)) return '';

    const amount = new BigNumber(usd).dividedBy(tokenPrice);
    const rounded = amount.gte(1)
        ? amount.decimalPlaces(Math.min(2, decimals), BigNumber.ROUND_HALF_UP).toFixed(Math.min(2, decimals))
        : amount.precision(4, BigNumber.ROUND_HALF_UP).decimalPlaces(decimals, BigNumber.ROUND_HALF_UP).toFixed();
    return new BigNumber(rounded).gt(0) ? rounded : '';
}
