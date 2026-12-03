// @vitest-environment jsdom

import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mocks, state } = vi.hoisted(() => ({
    mocks: {
        enqueueMessageFromError: vi.fn(),
        getAllConnectionsFormatted: vi.fn(),
        waitForLensManagerPrompt: vi.fn(),
    },
    state: {
        fireflySession: null as null | { profileId: string; payload?: { isNew?: boolean } },
    },
}));

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ prefetch: vi.fn(), replace: vi.fn() }),
}));
vi.mock('next/navigation.js', () => ({
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@dimensiondev/hooks/useMounted', () => ({ useMounted: () => true }));
vi.mock('#/configs/queryClient.js', async () => {
    const { QueryClient } = await import('@tanstack/react-query');
    return { queryClient: new QueryClient() };
});
vi.mock('#/app/[locale]/(whiteboard)/signup/pages/audio.js', () => ({
    playSignupAudio: vi.fn(),
    preloadSignupAudio: vi.fn(),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage: vi.fn(),
    enqueueMessageFromError: mocks.enqueueMessageFromError,
}));
vi.mock('#/helpers/getAllProfiles.js', () => ({ getAllAccounts: () => [] }));
vi.mock('#/helpers/getSignupRedirectPath.js', () => ({ getSignupRedirectPath: () => '/' }));
vi.mock('#/helpers/signupSeenChecks.js', () => ({
    getSignupSeenChecks: () => [],
    markSignupCheckSeen: vi.fn(),
}));
vi.mock('#/hooks/useAllConnections.js', () => ({ useAllConnections: () => ({ data: undefined }) }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: mocks.getAllConnectionsFormatted,
}));
vi.mock('#/providers/telemetry/captureSignupFlowEvent.js', () => ({ captureSignupFlowCompleteEvent: vi.fn() }));
vi.mock('#/providers/lens/setPrivyAsLensManager.js', () => ({
    waitForLensManagerPrompt: mocks.waitForLensManagerPrompt,
}));
vi.mock('#/services/account.js', () => ({ resumeFireflySession: vi.fn() }));
vi.mock('#/services/checkFireflyAccount.js', () => ({
    markFireflyAccountCreated: vi.fn(),
    recordFireflyAccountCheck: vi.fn(() => ({})),
}));
vi.mock('#/services/waitForMetricsSynced.js', () => ({ waitForMetricsSynced: () => Promise.resolve() }));
vi.mock('#/store/usePreferenceStore.js', () => ({
    usePreferencesState: { getState: () => ({ preferences: { FIREFLY_ACCOUNT_CHECKED_MAP: {} } }) },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => {
    const useFireflyProfileStore = Object.assign(() => ({ currentProfileSession: state.fireflySession }), {
        getState: () => ({ currentProfileSession: state.fireflySession }),
    });
    return { useFireflyProfileStore };
});
vi.mock('#/store/useProfileStore/useThirdPartyProfileStore.js', () => ({
    useThirdPartyProfileStore: { getState: () => ({ accounts: [] }) },
}));
vi.mock('#/store/useSignupFlowStore.js', () => {
    const flow = {
        accountId: null,
        completed: false,
        shown: [],
        backTo: vi.fn(),
        markCompleted: vi.fn(),
        markShown: vi.fn(),
        reset: vi.fn(),
        start: vi.fn(),
    };
    return {
        useSignupFlowStore: Object.assign(() => flow, {
            getState: () => flow,
            use: { shown: () => flow.shown },
        }),
    };
});

import { useSignupFlow } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { queryClient } from '#/configs/queryClient.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';

describe('useSignupFlow post-login checks', () => {
    beforeEach(() => {
        state.fireflySession = { profileId: 'firefly-b' };
        mocks.waitForLensManagerPrompt.mockResolvedValue(undefined);
        // the connections request stays in flight until the session transition cancels it
        mocks.getAllConnectionsFormatted.mockImplementation(() => new Promise(() => {}));
    });

    afterEach(() => {
        cleanup();
        queryClient.clear();
        vi.clearAllMocks();
    });

    it('stays quiet when a failed login rolls the Firefly session back mid-check', async () => {
        const { result } = renderHook(() => useSignupFlow());
        await waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledTimes(1));
        expect(result.current.busy).toBe(true);

        // resumeFireflySession's rollback: the store goes back to "no Firefly account", then
        // fireflySessionHolder.removeSession() cancels every viewer-scoped query
        state.fireflySession = null;
        await cancelAndRemoveFollowingQueries(queryClient);

        await waitFor(() => expect(result.current.busy).toBe(false));
        expect(mocks.enqueueMessageFromError).not.toHaveBeenCalled();
        expect(result.current.resolveError).toBe(false);
    });

    it('offers a retry without a toast when another session change cancels the check', async () => {
        const { result } = renderHook(() => useSignupFlow());
        await waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledTimes(1));

        // e.g. a social account removed: its holder's removeSession cancels every viewer-scoped
        // query while the Firefly session being checked stays
        await cancelAndRemoveFollowingQueries(queryClient);

        await waitFor(() => expect(result.current.busy).toBe(false));
        expect(mocks.enqueueMessageFromError).not.toHaveBeenCalled();
        expect(result.current.resolveError).toBe(true);
    });

    it('runs the checks for the account that replaced the cancelled one', async () => {
        const { result } = renderHook(() => useSignupFlow());
        await waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledTimes(1));

        state.fireflySession = { profileId: 'firefly-c' };
        await cancelAndRemoveFollowingQueries(queryClient);

        await waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledTimes(2));
        expect(mocks.enqueueMessageFromError).not.toHaveBeenCalled();
        expect(result.current.busy).toBe(true);
    });

    it('waits for the Lens manager prompt before running the checks', async () => {
        let closePrompt: () => void = () => {};
        mocks.waitForLensManagerPrompt.mockReturnValue(
            new Promise<void>((resolve) => {
                closePrompt = resolve;
            }),
        );

        const { result } = renderHook(() => useSignupFlow());
        await waitFor(() => expect(result.current.busy).toBe(true));
        expect(mocks.getAllConnectionsFormatted).not.toHaveBeenCalled();

        closePrompt();
        await waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledTimes(1));
    });

    it('still reports a genuine connections failure', async () => {
        const failure = new Error('connections failed');
        mocks.getAllConnectionsFormatted.mockImplementation(() => Promise.reject(failure));

        const { result } = renderHook(() => useSignupFlow());

        await waitFor(() => expect(result.current.resolveError).toBe(true), { timeout: 10_000 });
        expect(mocks.enqueueMessageFromError).toHaveBeenCalledWith(failure, expect.anything());
    }, 15_000);
});
