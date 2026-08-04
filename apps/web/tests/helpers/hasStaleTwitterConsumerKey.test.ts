import { describe, expect, test } from 'vitest';

import { hasStaleTwitterConsumerKey } from '@/helpers/hasStaleTwitterConsumerKey.js';

describe('hasStaleTwitterConsumerKey', () => {
    test('returns true when the consumerKey matches the known legacy developer account', () => {
        expect(hasStaleTwitterConsumerKey('cG1iCHvWUr8nwiqN43kY1QFXw')).toBe(true);
    });

    test('returns false when the consumerKey is the current developer account', () => {
        expect(hasStaleTwitterConsumerKey('some-other-key')).toBe(false);
    });

    test('returns false when consumerKey is missing', () => {
        expect(hasStaleTwitterConsumerKey(undefined)).toBe(false);
    });
});
