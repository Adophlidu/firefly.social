// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { handlers, reload, removeAllAccounts, writeHomeSessionHint } = vi.hoisted(() => ({
    handlers: new Map<string, () => void | Promise<void>>(),
    reload: vi.fn(),
    removeAllAccounts: vi.fn(),
    writeHomeSessionHint: vi.fn(),
}));

vi.mock('@dimensiondev/utils/bom', () => ({ bom: { location: { href: '', reload } } }));
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn() }));
vi.mock('#/helpers/dispatchCustomEvents.js', () => ({
    listenCustomEvent: (event: string, handler: () => void | Promise<void>) => {
        handlers.set(event, handler);
        return vi.fn();
    },
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueForbiddenMessage: vi.fn(),
    enqueueWarningMessage: vi.fn(),
}));
vi.mock('#/helpers/homeSessionHint.js', () => ({ writeHomeSessionHint }));
vi.mock('#/providers/base/SessionFactory.js', () => ({ SessionFactory: { createSession: vi.fn() } }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { session: {} } }));
vi.mock('#/services/account.js', () => ({
    removeAccountByProfileId: vi.fn(),
    removeAllAccounts,
    removeCurrentAccount: vi.fn(),
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: vi.fn() },
}));

import { EVENT_FIREFLY_SESSION_SWITCHED, EVENT_FIREFLY_SESSION_UNAUTHORIZED } from '#/constants/event.js';
import { useWatchAccountChange } from '#/hooks/useWatchAccountChange.js';

describe('useWatchAccountChange', () => {
    beforeEach(() => {
        handlers.clear();
        removeAllAccounts.mockReset();
        removeAllAccounts.mockResolvedValue(undefined);
        writeHomeSessionHint.mockClear();
        reload.mockClear();
    });

    test('persists the final signed-out hint even if the coordinator unmounts during unauthorized cleanup', async () => {
        let finishCleanup!: () => void;
        removeAllAccounts.mockReturnValue(
            new Promise<void>((resolve) => {
                finishCleanup = resolve;
            }),
        );
        const hook = renderHook(() => useWatchAccountChange());
        const handler = handlers.get(EVENT_FIREFLY_SESSION_UNAUTHORIZED)!;

        const handling = handler();
        hook.unmount();
        expect(writeHomeSessionHint).toHaveBeenCalledWith('0');
        expect(writeHomeSessionHint.mock.invocationCallOrder[0]).toBeLessThan(
            removeAllAccounts.mock.invocationCallOrder[0]!,
        );

        finishCleanup();
        await handling;
    });

    test('persists the final signed-out hint when local account cleanup fails', async () => {
        removeAllAccounts.mockRejectedValue(new Error('cleanup failed'));
        renderHook(() => useWatchAccountChange());
        const handler = handlers.get(EVENT_FIREFLY_SESSION_UNAUTHORIZED)!;

        await expect(handler()).rejects.toThrow('cleanup failed');

        expect(writeHomeSessionHint).toHaveBeenCalledWith('0');
    });

    test('reloads on a cross-tab account switch without deleting the newly shared session', () => {
        renderHook(() => useWatchAccountChange());
        const handler = handlers.get(EVENT_FIREFLY_SESSION_SWITCHED)!;

        handler();

        expect(reload).toHaveBeenCalledOnce();
        expect(removeAllAccounts).not.toHaveBeenCalled();
        expect(writeHomeSessionHint).not.toHaveBeenCalled();
    });
});
