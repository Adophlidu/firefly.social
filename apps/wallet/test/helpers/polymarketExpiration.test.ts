import { describe, expect, it, vi } from 'vitest';

import {
    BetLimitExpirationRule,
    BET_LIMIT_EXPIRATION_RULES,
    expirationRuleToAnalyticsValue,
    formatExpirationEtDate,
    nextMidnightEtUnixSeconds,
    PENDING_BACKEND_EXPIRATION_RULES,
    resolveOpenOrderExpiresAt,
    zonedTimeToUtcMs,
} from '#/helpers/polymarketExpiration.js';

function isoOf(unixSeconds: number | null) {
    expect(unixSeconds).not.toBeNull();
    return new Date((unixSeconds as number) * 1000).toISOString();
}

// 2026-08-12T18:00:00Z = Aug 12, 2:00 PM EDT.
const AUG_12_2PM_EDT_MS = Date.UTC(2026, 7, 12, 18, 0, 0);

describe('zonedTimeToUtcMs', () => {
    it('resolves an EDT wall time (UTC-4)', () => {
        // Aug 13, 2026 00:00 EDT -> 04:00 UTC
        expect(zonedTimeToUtcMs(2026, 8, 13, 0, 0, 0, 'America/New_York')).toBe(Date.UTC(2026, 7, 13, 4, 0, 0));
    });

    it('resolves an EST wall time (UTC-5)', () => {
        // Jan 15, 2027 00:00 EST -> 05:00 UTC
        expect(zonedTimeToUtcMs(2027, 1, 15, 0, 0, 0, 'America/New_York')).toBe(Date.UTC(2027, 0, 15, 5, 0, 0));
    });

    it('throws for an invalid time zone', () => {
        expect(() => zonedTimeToUtcMs(2026, 1, 1, 0, 0, 0, 'Mars/Olympus_Mons')).toThrow();
    });
});

describe('nextMidnightEtUnixSeconds', () => {
    it('returns tomorrow midnight ET on a normal evening', () => {
        // Aug 12, 2 PM EDT -> tonight's midnight is Aug 13, 12:00 AM EDT = 04:00 UTC
        expect(isoOf(nextMidnightEtUnixSeconds(AUG_12_2PM_EDT_MS))).toBe('2026-08-13T04:00:00.000Z');
    });

    it('rolls +1 day when the target is 60s away (< 180s buffer)', () => {
        // Aug 12, 11:59 PM EDT -> midnight is 60s away, roll to Aug 14
        const now = Date.UTC(2026, 7, 13, 3, 59, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-08-14T04:00:00.000Z');
    });

    it('does not roll when the target is 300s away', () => {
        // Aug 12, 11:55 PM EDT -> midnight is 300s away, keep tonight
        const now = Date.UTC(2026, 7, 13, 3, 55, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-08-13T04:00:00.000Z');
    });

    it('rolls when the target is exactly 180s away (client adds drift margin over the backend minimum)', () => {
        const now = Date.UTC(2026, 7, 13, 3, 57, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-08-14T04:00:00.000Z');
    });

    it('does not roll when the target is exactly 195s away (180s minimum + 15s margin, strict <)', () => {
        const now = Date.UTC(2026, 7, 13, 3, 56, 45);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-08-13T04:00:00.000Z');
    });

    it('rolls across a fall-back DST boundary (Oct 31 2026 23:57 ET -> Nov 2 00:00 EST)', () => {
        // 2026-11-01T03:57:01Z = Oct 31 23:57:01 EDT; Nov 1 midnight is 179s away,
        // inside the roll buffer. The +1 day target lands after the clocks fell
        // back, so it must use the EST offset (05:00 UTC, not 04:00).
        const now = Date.UTC(2026, 10, 1, 3, 57, 1);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-11-02T05:00:00.000Z');
    });

    it('uses the EST offset for the target before the spring-forward shift (2027)', () => {
        // Sat Mar 13, 2027 3:00 PM EST. DST starts Mar 14 at 2 AM ET, so the
        // Mar 14 midnight target is still EST -> 05:00 UTC.
        const now = Date.UTC(2027, 2, 13, 20, 0, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2027-03-14T05:00:00.000Z');
    });

    it('uses the EDT offset for the target after the spring-forward shift (2027)', () => {
        // Sun Mar 14, 2027 4:00 PM EDT (clocks already sprang forward) ->
        // Mar 15 midnight target is EDT -> 04:00 UTC.
        const now = Date.UTC(2027, 2, 14, 20, 0, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2027-03-15T04:00:00.000Z');
    });

    it('uses the EDT offset for the target before the fall-back shift (2026)', () => {
        // Sat Oct 31, 2026 4:00 PM EDT. DST ends Nov 1 at 2 AM ET, so the
        // Nov 1 midnight target is still EDT -> 04:00 UTC.
        const now = Date.UTC(2026, 9, 31, 20, 0, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-11-01T04:00:00.000Z');
    });

    it('uses the EST offset for the target after the fall-back shift (2026)', () => {
        // Sun Nov 1, 2026 3:00 PM EST (clocks already fell back) ->
        // Nov 2 midnight target is EST -> 05:00 UTC.
        const now = Date.UTC(2026, 10, 1, 20, 0, 0);
        expect(isoOf(nextMidnightEtUnixSeconds(now))).toBe('2026-11-02T05:00:00.000Z');
    });

    it('returns null when the computation throws', () => {
        const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
            throw new RangeError('invalid time zone');
        });
        try {
            expect(nextMidnightEtUnixSeconds(AUG_12_2PM_EDT_MS)).toBeNull();
        } finally {
            spy.mockRestore();
        }
    });
});

describe('formatExpirationEtDate', () => {
    it('formats the ET date in en', () => {
        const midnightEt = Date.UTC(2026, 7, 13, 4, 0, 0) / 1000;
        expect(formatExpirationEtDate(midnightEt, 'en')).toBe('Aug 13, 12:00 AM');
    });
});

describe('resolveOpenOrderExpiresAt', () => {
    it('prefers the backend-enriched expires_at', () => {
        expect(resolveOpenOrderExpiresAt({ expires_at: 1_755_086_400, expiration: '0' })).toBe(1_755_086_400);
    });

    it('falls back to a positive CLOB expiration', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '1755086400' })).toBe(1_755_086_400);
    });

    it('treats GTC expiration 0 as no expiry', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '0' })).toBeUndefined();
    });

    it('ignores a non-numeric CLOB expiration', () => {
        expect(resolveOpenOrderExpiresAt({ expiration: '' })).toBeUndefined();
        expect(resolveOpenOrderExpiresAt({})).toBeUndefined();
    });
});

describe('expirationRuleToAnalyticsValue', () => {
    it('maps every rule to its analytics literal', () => {
        expect(expirationRuleToAnalyticsValue(BetLimitExpirationRule.GTC)).toBe('Good Till Cancel');
        expect(expirationRuleToAnalyticsValue(BetLimitExpirationRule.IOC)).toBe('Immediate or Cancel');
        expect(expirationRuleToAnalyticsValue(BetLimitExpirationRule.DAY_ET)).toBe('12am ET');
    });

    it('covers every rule in the ordered list', () => {
        expect(BET_LIMIT_EXPIRATION_RULES).toHaveLength(3);
        for (const rule of BET_LIMIT_EXPIRATION_RULES) {
            expect(expirationRuleToAnalyticsValue(rule)).toBeTruthy();
        }
    });
});

describe('PENDING_BACKEND_EXPIRATION_RULES', () => {
    it('grays out IOC until the backend createLimitOrder whitelist accepts it (FW-8119)', () => {
        expect(PENDING_BACKEND_EXPIRATION_RULES.has(BetLimitExpirationRule.IOC)).toBe(true);
    });

    it('keeps the backend-supported rules selectable', () => {
        expect(PENDING_BACKEND_EXPIRATION_RULES.has(BetLimitExpirationRule.GTC)).toBe(false);
        expect(PENDING_BACKEND_EXPIRATION_RULES.has(BetLimitExpirationRule.DAY_ET)).toBe(false);
    });
});
