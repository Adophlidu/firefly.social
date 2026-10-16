/// @vitest-environment jsdom
/// @vitest-environment-options { "url": "https://firefly.social/dm-iframe/?to=0xpeer" }

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';
import { render } from '#tests/helpers/render.js';

const { enqueueMessageFromError, identity, mutateAsync, requestLogin, rerenderFromInside } = vi.hoisted(() => ({
    enqueueMessageFromError: vi.fn(),
    mutateAsync: vi.fn(),
    requestLogin: vi.fn(),
    identity: {
        current: null as { account: string; profileId: string; token: string; profile: null } | null,
    },
    // Set by the useLocalStorage mock below. Toggling it re-renders DirectMessages from within,
    // which is the only way past its `memo` — and is what really happens all day long as queries
    // settle and realtime invalidations land.
    rerenderFromInside: { current: (() => undefined) as (update: (value: boolean) => boolean) => void },
}));

vi.mock('#/bridge/host.js', () => ({ enqueueMessageFromError, requestLogin }));
vi.mock('@dimensiondev/assets/conversation-box.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/messages.svg', () => ({ default: () => null }));
vi.mock('#/components/DirectMessages/ConversationList.js', () => ({ ConversationList: () => null }));
vi.mock('#/components/DirectMessages/ConversationListToggle.js', () => ({ ConversationListToggle: () => null }));
vi.mock('#/components/DirectMessages/MessageThread.js', () => ({ MessageThread: () => null }));
vi.mock('#/components/DirectMessages/NewMessageModal.js', () => ({ NewMessageModal: () => null }));
vi.mock('#/hooks/useDmRealtime.js', () => ({ useDmRealtime: () => undefined }));
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => true }));
vi.mock('@dimensiondev/hooks/useLocalStorage', async () => {
    const { useState } = await import('react');
    return {
        useLocalStorage: (_key: string, initial: boolean) => {
            const [value, setValue] = useState(initial);
            rerenderFromInside.current = setValue;
            return [value, setValue];
        },
    };
});

vi.mock('#/hooks/useDirectMessages.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/hooks/useDirectMessages.js')>()),
    useAuthenticatedDmAccount: () => ({
        identity: identity.current,
        account: identity.current?.account,
        authenticatedAccount: identity.current?.account,
    }),
    useDmChannels: () => ({ data: undefined, error: null, isPending: false, isSuccess: true, refetch: vi.fn() }),
    useDmLastMessages: () => new Map(),
    // A fresh object every render, exactly like the real `useMutation` result — which is what made
    // re-arming the intent on failure loop.
    useStartDmChat: () => ({ mutateAsync }),
}));

beforeEach(() => {
    identity.current = { account: '0xme', profileId: 'lens/me', token: 't', profile: null };
    mutateAsync.mockRejectedValue(new Error('Orb is down'));
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('DirectMessages ?to= intent', () => {
    test('gives up after one failed attempt instead of retrying forever', async () => {
        render(createElement(DirectMessages));

        // Let the intent effect run and its rejection settle.
        await act(async () => undefined);
        expect(mutateAsync).toHaveBeenCalledTimes(1);
        expect(mutateAsync).toHaveBeenCalledWith('0xpeer');
        expect(enqueueMessageFromError).toHaveBeenCalledTimes(1);

        // Every re-render hands the effect a fresh mutation object, so its dependencies change and
        // it runs again. Only the "already handled" marker stops a request-and-toast loop here.
        for (let attempt = 0; attempt < 3; attempt += 1) {
            await act(async () => {
                rerenderFromInside.current((value) => !value);
            });
        }

        expect(mutateAsync).toHaveBeenCalledTimes(1);
        expect(enqueueMessageFromError).toHaveBeenCalledTimes(1);
    });

    test('asks the host to sign the user in when no Lens identity is stored', async () => {
        identity.current = null;

        render(createElement(DirectMessages));
        await act(async () => undefined);

        fireEvent.click(screen.getByRole('button', { name: 'Sign in with Lens' }));

        expect(requestLogin).toHaveBeenCalled();
        expect(mutateAsync).not.toHaveBeenCalled();
    });
});
