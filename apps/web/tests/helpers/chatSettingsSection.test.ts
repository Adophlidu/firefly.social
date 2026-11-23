import { describe, expect, it } from 'vitest';

import { buildChatSettingsPath, parseChatSettingsSection } from '#/helpers/chatSettingsSection.js';

describe('parseChatSettingsSection', () => {
    it('accepts nav sections and the redeem/shared sub-pages', () => {
        expect(parseChatSettingsSection('privacy')).toBe('privacy');
        expect(parseChatSettingsSection('redeem')).toBe('redeem');
        expect(parseChatSettingsSection('shared')).toBe('shared');
    });

    it('rejects anything else', () => {
        expect(parseChatSettingsSection(undefined)).toBeUndefined();
        expect(parseChatSettingsSection('')).toBeUndefined();
        expect(parseChatSettingsSection('nope')).toBeUndefined();
    });
});

describe('buildChatSettingsPath', () => {
    it('puts the section in the path', () => {
        expect(buildChatSettingsPath()).toBe('/chat/settings');
        expect(buildChatSettingsPath('privacy')).toBe('/chat/settings/privacy');
    });

    it('keeps from as an encoded query param', () => {
        expect(buildChatSettingsPath('shared', 'a/b')).toBe('/chat/settings/shared?from=a%2Fb');
        expect(buildChatSettingsPath(undefined, 'sess_1')).toBe('/chat/settings?from=sess_1');
    });
});
