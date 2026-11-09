import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';

export type TipsFormStep = 'recipient' | 'token' | 'amount';
export type InitialTipsDestination = 'no-wallet' | TipsFormStep;

export enum TipsRoutePath {
    NO_AVAILABLE_WALLET = '/no-available-wallet',
    SELECT_TOKEN = '/select-token',
    SELECT_RECIPIENT = '/select-recipient',
    AMOUNT = '/amount',
    LOADING = '/',
    SUCCESS = '/success',
}

const TIPS_FORM_STEPS: TipsFormStep[] = ['recipient', 'token', 'amount'];

export function resolveInitialTipsRoute(recipientCount: number): InitialTipsDestination {
    if (recipientCount <= 0) return 'no-wallet';
    return recipientCount > 1 ? 'recipient' : 'token';
}

export function isTipsStepReached(step: TipsFormStep, current: TipsFormStep): boolean {
    return TIPS_FORM_STEPS.indexOf(step) <= TIPS_FORM_STEPS.indexOf(current);
}

export function tipsPathForStep(step: InitialTipsDestination): TipsRoutePath {
    switch (step) {
        case 'no-wallet':
            return TipsRoutePath.NO_AVAILABLE_WALLET;
        case 'recipient':
            return TipsRoutePath.SELECT_RECIPIENT;
        case 'token':
            return TipsRoutePath.SELECT_TOKEN;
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
