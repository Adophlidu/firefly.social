import { describe, expect, test, vi } from 'vitest';

import { SingletonModal } from './SingletonModal.js';

function registerEcho<OpenProps, CloseProps>(modal: SingletonModal<OpenProps, CloseProps>) {
    const state = { open: false, lastOpen: undefined as OpenProps | undefined };
    modal.register((onOpen, onClose, onAbort) => ({
        peek: () => state.open,
        open(props) {
            state.open = true;
            state.lastOpen = props;
            onOpen(props);
        },
        close(props) {
            state.open = false;
            onClose(props);
        },
        abort(error) {
            state.open = false;
            onAbort(error);
        },
    }));
    return state;
}

describe('SingletonModal', () => {
    test('open and close dispatch to the registered modal', () => {
        const modal = new SingletonModal<{ id: string }, boolean>();
        const state = registerEcho(modal);

        modal.open({ id: 'a' });
        expect(state.open).toBe(true);
        expect(state.lastOpen).toEqual({ id: 'a' });
        expect(modal.peek()).toBe(true);

        modal.close(true);
        expect(state.open).toBe(false);
        expect(modal.peek()).toBe(false);
    });

    test('openAndWaitForClose resolves on close and rejects on abort', async () => {
        const modal = new SingletonModal<void, string>();
        registerEcho(modal);

        const pending = modal.openAndWaitForClose();
        modal.close('done');
        await expect(pending).resolves.toBe('done');

        const aborted = modal.openAndWaitForClose();
        modal.abort(new Error('cancelled'));
        await expect(aborted).rejects.toThrow('cancelled');
    });

    test('warns when opening before register', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const modal = new SingletonModal<void, void>();
        modal.open();
        expect(warn).toHaveBeenCalledWith("[SingletonModal]: The modal hasn't registered yet.");
        warn.mockRestore();
    });

    test('unregister clears dispatchers', () => {
        const modal = new SingletonModal<void, void>();
        registerEcho(modal);
        modal.open();
        expect(modal.peek()).toBe(true);

        modal.register(null);
        modal.close();
        expect(modal.peek()).toBe(true);
    });
});
