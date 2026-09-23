import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MarketsWebSocketProvider } from '../src/MarketsWebSocketProvider.js';

class FakeWebSocket {
    static OPEN = 1;
    static instances: FakeWebSocket[] = [];

    readyState = 0;
    sent: string[] = [];
    onopen: ((event: Event) => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    onclose: ((event: CloseEvent) => void) | null = null;

    constructor(public url: string) {
        FakeWebSocket.instances.push(this);
    }

    send(data: string) {
        this.sent.push(data);
    }

    close() {
        this.readyState = 3;
    }

    open() {
        this.readyState = FakeWebSocket.OPEN;
        this.onopen?.(new Event('open'));
    }

    receive(data: unknown) {
        this.onmessage?.({ data: JSON.stringify(data) } as MessageEvent);
    }
}

const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

describe('MarketsWebSocketProvider', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        FakeWebSocket.instances = [];
        vi.stubGlobal('WebSocket', FakeWebSocket);
        vi.stubGlobal('window', globalThis);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('subscribes to the asset ids once the socket opens and forwards messages', () => {
        const provider = new MarketsWebSocketProvider(logger);
        const callback = vi.fn();
        provider.subscribeToMarket(['asset-1'], callback);

        const socket = FakeWebSocket.instances[0];
        socket.open();
        expect(JSON.parse(socket.sent[0])).toMatchObject({ assets_ids: ['asset-1'] });

        socket.receive({ event_type: 'price_change', price_changes: [] });
        expect(callback).toHaveBeenCalledWith({ event_type: 'price_change', price_changes: [] });
        provider.close();
    });

    it('stops notifying a callback after it unsubscribes', () => {
        const provider = new MarketsWebSocketProvider(logger);
        const callback = vi.fn();
        const unsubscribe = provider.subscribeToMarket(['asset-1'], callback);
        const socket = FakeWebSocket.instances[0];
        socket.open();

        unsubscribe();
        socket.receive({ event_type: 'price_change', price_changes: [] });
        expect(callback).not.toHaveBeenCalled();
        provider.close();
    });

    it('does not reconnect after close() while a reconnect is pending', () => {
        const provider = new MarketsWebSocketProvider(logger);
        provider.subscribeToMarket(['asset-1'], vi.fn());
        FakeWebSocket.instances[0].onerror?.(new Event('error'));

        provider.close();
        vi.runAllTimers();
        expect(FakeWebSocket.instances).toHaveLength(1);
    });
});
