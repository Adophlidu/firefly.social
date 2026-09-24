import { describe, expect, it } from 'vitest';

import { resolvePinCodeStatus } from '#/helpers/resolvePinCodeStatus.js';

const enabled = { enable: true, is_set_pin_code: true };
const disabled = { enable: false, is_set_pin_code: false };

describe('resolvePinCodeStatus', () => {
    it('uses the freshly fetched status when the request succeeded', () => {
        expect(resolvePinCodeStatus(disabled, enabled)).toBe(disabled);
        expect(resolvePinCodeStatus(enabled, undefined)).toBe(enabled);
    });

    it('falls back to the last known status when the request failed', () => {
        expect(resolvePinCodeStatus(undefined, enabled)).toBe(enabled);
    });

    it('fails closed when the request failed and nothing is known', () => {
        expect(resolvePinCodeStatus(undefined, undefined)).toBeNull();
    });
});
