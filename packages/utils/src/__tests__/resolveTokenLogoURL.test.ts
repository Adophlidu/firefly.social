import { describe, expect, it } from 'vitest';

import { resolveTokenLogoURL } from '../resolveTokenLogoURL';

describe('resolveTokenLogoURL', () => {
    it('builds a stamp.firefly.land logo URL from a chain id and address', () => {
        expect(resolveTokenLogoURL(1, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')).toBe(
            'https://stamp.firefly.land/logo/1/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        );
    });
});
