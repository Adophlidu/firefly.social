/// @vitest-environment jsdom

import { act, cleanup, render } from '@testing-library/react';
import { createElement, useEffect } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/native-bridge', () => ({ nativeBridgeProvider: { supported: false } }));
vi.mock('#/esm/Script.js', () => ({
    Script: ({ onReady }: { onReady: () => void }) => {
        useEffect(() => onReady(), [onReady]);
        return null;
    },
}));
vi.mock('#/hooks/useIsLogin.js', () => ({ useIsLogin: () => false }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => false }));
vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({ usePersistedProfilesReady: () => true }));
vi.mock('#/libs/Logger.js', () => ({ logger: { error: vi.fn() } }));
vi.mock('#/services/connectThirdPartySession.js', () => ({
    connectGoogleIdToken: vi.fn(),
    reportThirdPartySessionError: vi.fn(),
}));
vi.mock('#/store/useProfileStore/useThirdPartyProfileStore.js', () => ({
    useThirdPartyProfileStore: { use: { status: () => 'idle' }, getState: () => ({ __setStatus__: vi.fn() }) },
}));

const accountsId = { initialize: vi.fn(), prompt: vi.fn(), cancel: vi.fn() };
(window as unknown as { google: unknown }).google = { accounts: { id: accountsId } };

const { GoogleOneTap } = await import('#/components/Login/GoogleOneTap.js');

afterEach(() => cleanup());

describe('GoogleOneTap', () => {
    test('prompts once per page load and dismisses the prompt on leave', async () => {
        vi.useFakeTimers();

        const first = render(createElement(GoogleOneTap, { clientId: 'client' }));
        expect(accountsId.initialize).toHaveBeenCalledTimes(1);
        expect(accountsId.prompt).toHaveBeenCalledTimes(1);

        first.unmount();
        await act(() => vi.runAllTimersAsync());
        expect(accountsId.cancel).toHaveBeenCalledTimes(1);

        render(createElement(GoogleOneTap, { clientId: 'client' }));
        expect(accountsId.initialize).toHaveBeenCalledTimes(1);
        expect(accountsId.prompt).toHaveBeenCalledTimes(1);

        vi.useRealTimers();
    });
});
