import { type PerpsBuilderFee, resolvePerpsBuilderFee } from '@dimensiondev/perps-core';
import { BigNumber } from 'bignumber.js';

export interface PerpsFeeConfigInput {
    builderAddress?: string | null;
    /** Tenths of a basis point, Hyperliquid's `builder.f` unit (`50` = 0.05%). */
    builderFee?: string | number | null;
    referralCode?: string | null;
}

export interface PerpsFeeConfig {
    builder?: PerpsBuilderFee;
    referralCode?: string;
}

/** MX-19206 values, used when `GET /v1/perps/config` fails or leaves a field unset. */
export const PERPS_FEE_CONFIG_FALLBACK = {
    builderAddress: '0x0dc7de089e145ecd11f2388efac04ce54d5b054e',
    builderFee: 50,
    referralCode: 'FIREFLYAPP',
} satisfies PerpsFeeConfigInput;

/** Hyperliquid stops accepting a referral code once the user has traded this much volume (USD). */
const PERPS_REFERRAL_VOLUME_LIMIT = 10_000;

/**
 * Fills what the backend left unset or invalid from the client fallback, so a missing env var on the
 * server never silently turns the builder fee or the referral off. The builder address and fee are one unit
 * (the user approves a fee for a specific builder), so either both come from the backend or neither.
 */
export function withPerpsFeeConfigFallback(input: PerpsFeeConfigInput | null | undefined): PerpsFeeConfigInput {
    const hasBuilder = Boolean(resolvePerpsBuilderFee(input?.builderAddress, input?.builderFee));
    return {
        builderAddress: hasBuilder ? input?.builderAddress : PERPS_FEE_CONFIG_FALLBACK.builderAddress,
        builderFee: hasBuilder ? input?.builderFee : PERPS_FEE_CONFIG_FALLBACK.builderFee,
        referralCode: input?.referralCode?.trim() || PERPS_FEE_CONFIG_FALLBACK.referralCode,
    };
}

/** Invalid builder fields turn the builder fee off; a blank referral code turns referral binding off. */
export function resolvePerpsFeeConfig(input: PerpsFeeConfigInput): PerpsFeeConfig {
    const referralCode = input.referralCode?.trim();
    return {
        builder: resolvePerpsBuilderFee(input.builderAddress, input.builderFee),
        referralCode: referralCode || undefined,
    };
}

export interface PerpsReferralState {
    referredBy: unknown;
    cumVlm: string;
}

/** A referral code can be bound only by a user without a referrer who is still under the volume limit. */
export function canBindPerpsReferral(state: PerpsReferralState | undefined): boolean {
    if (!state || state.referredBy) return false;
    const volume = new BigNumber(state.cumVlm);
    return volume.isFinite() && volume.lt(PERPS_REFERRAL_VOLUME_LIMIT);
}
