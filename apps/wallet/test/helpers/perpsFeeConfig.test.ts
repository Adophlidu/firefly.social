import { describe, expect, it } from 'vitest';

import {
    canBindPerpsReferral,
    PERPS_FEE_CONFIG_FALLBACK,
    resolvePerpsFeeConfig,
    withPerpsFeeConfigFallback,
} from '#/helpers/perpsFeeConfig.js';

describe('resolvePerpsFeeConfig', () => {
    it('resolves the client fallback', () => {
        expect(resolvePerpsFeeConfig(PERPS_FEE_CONFIG_FALLBACK)).toEqual({
            builder: { address: '0x0dc7de089e145ecd11f2388efac04ce54d5b054e', fee: 50 },
            referralCode: 'FIREFLYAPP',
        });
    });

    it('turns the builder fee off when the builder fields are invalid', () => {
        expect(resolvePerpsFeeConfig({ builderAddress: '0x123', builderFee: 50 }).builder).toBeUndefined();
        expect(resolvePerpsFeeConfig({ ...PERPS_FEE_CONFIG_FALLBACK, builderFee: 101 }).builder).toBeUndefined();
        expect(resolvePerpsFeeConfig({ ...PERPS_FEE_CONFIG_FALLBACK, builderFee: null }).builder).toBeUndefined();
    });

    it('turns referral binding off for a blank code', () => {
        expect(
            resolvePerpsFeeConfig({ ...PERPS_FEE_CONFIG_FALLBACK, referralCode: '  ' }).referralCode,
        ).toBeUndefined();
        expect(
            resolvePerpsFeeConfig({ ...PERPS_FEE_CONFIG_FALLBACK, referralCode: null }).referralCode,
        ).toBeUndefined();
        expect(resolvePerpsFeeConfig({ referralCode: ' CODE ' }).referralCode).toBe('CODE');
    });
});

describe('canBindPerpsReferral', () => {
    it('allows a user without a referrer under the volume limit', () => {
        expect(canBindPerpsReferral({ referredBy: null, cumVlm: '0.0' })).toBe(true);
        expect(canBindPerpsReferral({ referredBy: null, cumVlm: '9999.99' })).toBe(true);
    });

    it('rejects a user who already has a referrer', () => {
        expect(canBindPerpsReferral({ referredBy: { referrer: '0x1', code: 'OTHER' }, cumVlm: '0' })).toBe(false);
    });

    it('rejects a user at or over the volume limit, and unknown state', () => {
        expect(canBindPerpsReferral({ referredBy: null, cumVlm: '10000' })).toBe(false);
        expect(canBindPerpsReferral({ referredBy: null, cumVlm: 'NaN' })).toBe(false);
        expect(canBindPerpsReferral(undefined)).toBe(false);
    });
});

describe('withPerpsFeeConfigFallback', () => {
    const REMOTE = {
        builderAddress: '0x2222222222222222222222222222222222222222',
        builderFee: 30,
        referralCode: 'REMOTE',
    };

    it('keeps a complete backend config', () => {
        expect(withPerpsFeeConfigFallback(REMOTE)).toEqual(REMOTE);
    });

    it('uses the fallback when the request failed', () => {
        expect(withPerpsFeeConfigFallback(null)).toEqual(PERPS_FEE_CONFIG_FALLBACK);
        expect(withPerpsFeeConfigFallback(undefined)).toEqual(PERPS_FEE_CONFIG_FALLBACK);
    });

    it('uses the fallback for the unset values the backend returns', () => {
        expect(withPerpsFeeConfigFallback({ builderAddress: '', builderFee: 0, referralCode: '' })).toEqual(
            PERPS_FEE_CONFIG_FALLBACK,
        );
        expect(withPerpsFeeConfigFallback({ ...REMOTE, referralCode: '  ' }).referralCode).toBe('FIREFLYAPP');
    });

    it('replaces the builder address and fee together', () => {
        const fallbackBuilder = {
            builderAddress: PERPS_FEE_CONFIG_FALLBACK.builderAddress,
            builderFee: PERPS_FEE_CONFIG_FALLBACK.builderFee,
        };
        for (const builder of [
            { builderFee: 0 },
            { builderAddress: '' },
            { builderAddress: '0x123' },
            { builderFee: 101 },
        ]) {
            expect(withPerpsFeeConfigFallback({ ...REMOTE, ...builder })).toEqual({
                ...fallbackBuilder,
                referralCode: 'REMOTE',
            });
        }
    });
});
