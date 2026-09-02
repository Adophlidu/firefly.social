import type { SwapActivity, SwapToken, SwapTradeType } from '#/providers/types/Firefly.js';

export type SwapActivityPresentationKind = SwapTradeType | 'bridge';
export type SwapActivitySurface = 'feed' | 'detail' | 'token';

export interface ResolveSwapActivityPresentationOptions {
    surface?: SwapActivitySurface;
    chainId?: number | null;
    tokenAddress?: string | null;
}

export interface SwapActivityPresentation {
    kind: SwapActivityPresentationKind;
    isLegacy: boolean;
    targetToken?: SwapToken;
    targetChainId: number;
    cardMode: 'target' | 'both' | 'none';
    showTrade: boolean;
}

const SWAP_TRADE_TYPES = new Set<SwapTradeType>(['buy', 'sell', 'swap']);
const HEX_ADDRESS_PATTERN = /^0x[0-9a-f]+$/i;

function isSwapTradeType(value: unknown): value is SwapTradeType {
    return typeof value === 'string' && SWAP_TRADE_TYPES.has(value as SwapTradeType);
}

function isSameTokenAddress(left?: string | null, right?: string | null): boolean {
    return !!left && !!right && left.toLowerCase() === right.toLowerCase();
}

function getTargetChainId(activity: SwapActivity, kind: SwapActivityPresentationKind): number {
    return kind === 'sell' ? activity.chain_id : (activity.to_chain_id ?? activity.chain_id);
}

function resolveTokenPresentation(
    activity: SwapActivity,
    options: ResolveSwapActivityPresentationOptions,
): SwapActivityPresentation | null {
    const { chainId, tokenAddress } = options;
    if (chainId === null || chainId === undefined || !tokenAddress) return null;

    const destinationChainId = activity.to_chain_id ?? activity.chain_id;
    const isSell = activity.chain_id === chainId && isSameTokenAddress(activity.from_token?.address, tokenAddress);
    const isBuy = destinationChainId === chainId && isSameTokenAddress(activity.to_token?.address, tokenAddress);
    const kind = isSell ? 'sell' : isBuy ? 'buy' : null;
    if (!kind) return null;

    const targetToken = activity.target_token ?? undefined;
    return {
        kind,
        isLegacy: false,
        ...(targetToken ? { targetToken } : {}),
        targetChainId: getTargetChainId(activity, kind),
        cardMode: targetToken ? 'target' : 'none',
        showTrade: false,
    };
}

export function resolveSwapActivityPresentation(
    activity: SwapActivity,
    options: ResolveSwapActivityPresentationOptions = {},
): SwapActivityPresentation | null {
    const surface = options.surface ?? 'feed';
    if (surface === 'token') return resolveTokenPresentation(activity, options);

    const targetToken = activity.target_token ?? undefined;
    const tradeType = isSwapTradeType(activity.type) ? activity.type : undefined;
    const hasCurrentPresentation = tradeType !== undefined && targetToken !== undefined;
    let kind: SwapActivityPresentationKind = 'swap';
    if (activity.is_cross_chain) kind = 'bridge';
    else if (tradeType && targetToken) kind = tradeType;

    return {
        kind,
        isLegacy: !hasCurrentPresentation,
        ...(tradeType && targetToken ? { targetToken } : {}),
        targetChainId: getTargetChainId(activity, kind),
        cardMode: surface === 'detail' || kind === 'swap' || kind === 'bridge' ? 'both' : 'target',
        showTrade: true,
    };
}

export function getSafeSwapDisplayLabel(value: string | null | undefined): string | null {
    const label = value?.trim();
    if (!label || HEX_ADDRESS_PATTERN.test(label)) return null;
    return label;
}
