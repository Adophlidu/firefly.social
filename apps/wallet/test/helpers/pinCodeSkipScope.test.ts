import { describe, expect, it } from 'vitest';

import {
    beginHostRequest,
    beginPinCodeSkipScope,
    isPinCodeSkipActive,
    PIN_CODE_SKIP_SCOPE_TTL_MS,
} from '#/helpers/pinCodeSkipScope.js';

describe('pinCodeSkipScope', () => {
    it('is inactive by default', () => {
        expect(isPinCodeSkipActive()).toBe(false);
    });

    it('is active only while a scope is open', () => {
        const endScope = beginPinCodeSkipScope();
        expect(isPinCodeSkipActive()).toBe(true);
        endScope();
        expect(isPinCodeSkipActive()).toBe(false);
    });

    it('stays active until the last overlapping scope closes', () => {
        const endFirst = beginPinCodeSkipScope();
        const endSecond = beginPinCodeSkipScope();
        endFirst();
        expect(isPinCodeSkipActive()).toBe(true);
        endSecond();
        expect(isPinCodeSkipActive()).toBe(false);
    });

    it('expires a scope its owner never closed', () => {
        const openedAt = 1_000_000;
        beginPinCodeSkipScope(openedAt);
        expect(isPinCodeSkipActive(openedAt + PIN_CODE_SKIP_SCOPE_TTL_MS - 1)).toBe(true);
        expect(isPinCodeSkipActive(openedAt + PIN_CODE_SKIP_SCOPE_TTL_MS)).toBe(false);
    });

    it('never applies while a host-relayed request is in flight', () => {
        const endScope = beginPinCodeSkipScope();
        const endHostRequest = beginHostRequest();
        expect(isPinCodeSkipActive()).toBe(false);
        endHostRequest();
        endHostRequest();
        expect(isPinCodeSkipActive()).toBe(true);
        endScope();
    });
});
