import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { describe, expect, test, vi } from 'vitest';

const getEventDetail = vi.hoisted(() => vi.fn(async () => null));
vi.mock('#/providers/firefly/prediction/getEventDetail.js', () => ({ getEventDetail }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => Locale.zhHans }));

const { betsEventBySlugQueryOptions, canonicalBetsEventBySlugQueryOptions } =
    await import('#/hooks/prediction/useBetsEventBySlug.js');

describe('canonicalBetsEventBySlugQueryOptions', () => {
    test('fetches the event without a locale, under a key apart from the localised copy', async () => {
        const canonical = canonicalBetsEventBySlugQueryOptions('fed');
        expect(canonical.queryKey).not.toEqual(betsEventBySlugQueryOptions('fed', Locale.zhHans).queryKey);
        await (canonical.queryFn as () => Promise<unknown>)();
        expect(getEventDetail).toHaveBeenCalledWith(PredictionPlatform.Polymarket, { id: 'fed', isMutil: false });
    });
});
