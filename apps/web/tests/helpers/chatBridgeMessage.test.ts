import { describe, expect, test } from 'vitest';

import { isChatBridgeMessage, toChatSettingsOpenSection } from '#/helpers/chatBridgeMessage.js';

describe('isChatBridgeMessage', () => {
    test('accepts envelopes from the chat frame', () => {
        expect(isChatBridgeMessage({ source: 'firefly-chat', type: 'painted' })).toBe(true);
    });

    test.each([null, undefined, 'firefly-chat', 1, {}, { source: 'firefly-web', type: 'compose' }])(
        'rejects %s',
        (value) => {
            expect(isChatBridgeMessage(value)).toBe(false);
        },
    );
});

describe('toChatSettingsOpenSection', () => {
    test.each(['usage', 'redeem'] as const)('keeps %s', (section) => {
        expect(toChatSettingsOpenSection(section)).toBe(section);
    });

    test.each(['general', 'shared', undefined, 1, { section: 'usage' }])('drops %s', (section) => {
        expect(toChatSettingsOpenSection(section)).toBeUndefined();
    });
});
