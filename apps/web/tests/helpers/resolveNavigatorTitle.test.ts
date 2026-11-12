import { describe, expect, test } from 'vitest';

import { resolveNavigatorTitle } from '#/helpers/resolveNavigatorTitle.js';

describe('resolveNavigatorTitle', () => {
    test('drops the site name suffix', () => {
        expect(resolveNavigatorTitle('Notifications • Firefly ✨ Everything App for Web3 Natives')).toBe(
            'Notifications',
        );
    });

    test('keeps every word of a multi-word name', () => {
        expect(resolveNavigatorTitle('Melyssa Prosacco • Firefly')).toBe('Melyssa Prosacco');
    });

    test('unwraps SEO titles', () => {
        expect(resolveNavigatorTitle('View Farcaster Devs on Firefly')).toBe('Farcaster Devs');
        expect(resolveNavigatorTitle("View @vitalik's post on Firefly")).toBe("@vitalik's post");
        expect(resolveNavigatorTitle('View $ETH on Firefly')).toBe('$ETH');
    });

    test('leaves other titles alone', () => {
        expect(resolveNavigatorTitle('Track World Cup predictions on Firefly')).toBe('Track World Cup predictions');
        expect(resolveNavigatorTitle('Firefly')).toBe('Firefly');
        expect(resolveNavigatorTitle('')).toBe('');
    });
});
