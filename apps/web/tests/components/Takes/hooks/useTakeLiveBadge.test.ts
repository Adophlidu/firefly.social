import { describe, expect, test } from 'vitest';

import { takeLiveBadgeQueryOptions } from '#/components/Takes/hooks/useTakeLiveBadge.js';

describe('takeLiveBadgeQueryOptions', () => {
    test('a failed lookup is not retried when another cell mounts on it', () => {
        // Retrying on mount flips the query back to pending, which the Takes filter hides and
        // remounts in a loop (the author's cell flickers and the lookup fires twice a second).
        const options = takeLiveBadgeQueryOptions('0xabc', { family: 'perps', coin: 'BTC' });
        expect(options.retryOnMount).toBe(false);
        expect(options.retry).toBe(1);
    });
});
