import { SignupStep } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getSignupSeenChecks, markSignupCheckSeen } from '#/helpers/signupSeenChecks.js';

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
    };
}

describe('signup seen checks', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { localStorage: createStorage() });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('records each check once per account', () => {
        markSignupCheckSeen('a', SignupStep.AddEmail);
        markSignupCheckSeen('a', SignupStep.AddEmail);
        markSignupCheckSeen('a', SignupStep.ConnectAccounts);

        expect(getSignupSeenChecks('a')).toEqual([SignupStep.AddEmail, SignupStep.ConnectAccounts]);
        expect(getSignupSeenChecks('b')).toEqual([]);
    });

    it('returns nothing without storage', () => {
        vi.stubGlobal('window', undefined);

        markSignupCheckSeen('a', SignupStep.AddEmail);
        expect(getSignupSeenChecks('a')).toEqual([]);
    });
});
