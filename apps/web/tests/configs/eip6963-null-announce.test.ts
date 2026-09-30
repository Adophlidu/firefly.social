/// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { createStore } from 'mipd';

// Regression: exception 4328388 — an extension dispatched
// 'eip6963:announceProvider' without { detail }, so the listener received
// null and providerDetail.info threw. The patched mipd ignores such events.
describe('EIP-6963 announce events with a null detail', () => {
    let store: ReturnType<typeof createStore>;

    afterEach(() => {
        store.destroy();
    });

    it('ignores announce events without a detail object', () => {
        store = createStore();

        expect(() => {
            window.dispatchEvent(new CustomEvent('eip6963:announceProvider'));
            window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: {} }));
        }).not.toThrow();

        expect(store.getProviders()).toEqual([]);
    });

    it('still registers providers announcing a valid detail', () => {
        store = createStore();

        window.dispatchEvent(
            new CustomEvent('eip6963:announceProvider', {
                detail: {
                    info: {
                        uuid: '350670db-19c9-4d4b-8fbf-bf5d0e0fe9d5',
                        name: 'Example Wallet',
                        icon: 'data:image/svg+xml,<svg/>',
                        rdns: 'com.example.wallet',
                    },
                    provider: {},
                },
            }),
        );

        expect(store.getProviders()).toHaveLength(1);
        expect(store.getProviders()[0]?.info.rdns).toBe('com.example.wallet');
    });
});
