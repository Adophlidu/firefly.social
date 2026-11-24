/** The fields of an open Hyperliquid position the exposure is computed from. */
export interface PerpsExposurePosition {
    /** Signed size: positive is long, negative is short. */
    szi: string;
    /** Notional value in USD, always positive. */
    positionValue: string;
    marginUsed: string;
}

export type PerpsDirectionBias = 'very-bullish' | 'bullish' | 'neutral' | 'bearish' | 'very-bearish';

export interface PerpsExposure {
    longNotional: number;
    shortNotional: number;
    /** Long notional over all open notional; unset without open positions. */
    longShare?: number;
    bias?: PerpsDirectionBias;
    /** Open notional over account value; unset without equity. */
    leverage?: number;
    /** Margin held by the positions over account value; unset without equity. */
    marginUsage?: number;
    /** Account value not held as margin, never below zero. */
    freeMargin?: number;
}

function resolveBias(longShare: number): PerpsDirectionBias {
    if (longShare >= 0.8) return 'very-bullish';
    if (longShare >= 0.6) return 'bullish';
    if (longShare > 0.4) return 'neutral';
    if (longShare > 0.2) return 'bearish';
    return 'very-bearish';
}

/**
 * Where an account stands right now, from its open positions: which way it leans, how much it
 * has on relative to its equity, and how much of the equity is tied up as margin.
 */
export function computePerpsExposure(positions: PerpsExposurePosition[], accountValue?: number): PerpsExposure {
    let longNotional = 0;
    let shortNotional = 0;
    let marginUsed = 0;
    for (const position of positions) {
        const value = Number(position.positionValue);
        const size = Number(position.szi);
        if (!Number.isFinite(value) || !Number.isFinite(size) || size === 0) continue;
        if (size > 0) longNotional += value;
        else shortNotional += value;
        marginUsed += Number(position.marginUsed) || 0;
    }

    const notional = longNotional + shortNotional;
    const longShare = notional > 0 ? longNotional / notional : undefined;
    const hasEquity = accountValue !== undefined && Number.isFinite(accountValue) && accountValue > 0;

    return {
        longNotional,
        shortNotional,
        longShare,
        bias: longShare === undefined ? undefined : resolveBias(longShare),
        leverage: hasEquity ? notional / accountValue : undefined,
        marginUsage: hasEquity ? marginUsed / accountValue : undefined,
        freeMargin: hasEquity ? Math.max(accountValue - marginUsed, 0) : undefined,
    };
}
