import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { POLYMARKET_POLYBOLT_WS_URL } from '#/providers/prediction/polymarket/constants.js';
import { PolyboltWebSocketProvider } from '#/providers/prediction/polymarket/PolyboltWebSocketProvider.js';

vi.mock('#/libs/Logger.js', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const credentials = { apiKey: 'key-1', secret: 'secret-1', passphrase: 'pass-1' };

class FakeWebSocket {
    static OPEN = 1;
    static instances: FakeWebSocket[] = [];

    readyState = 0;
    sent: Array<Record<string, unknown>> = [];
    onopen: ((event: Event) => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    onclose: ((event: CloseEvent) => void) | null = null;

    constructor(public url: string) {
        FakeWebSocket.instances.push(this);
    }

    send(data: string) {
        this.sent.push(JSON.parse(data));
    }

    close(code = 1000) {
        this.readyState = 3;
        this.onclose?.({ code } as CloseEvent);
    }

    open() {
        this.readyState = FakeWebSocket.OPEN;
        this.onopen?.(new Event('open'));
    }

    receive(data: unknown) {
        this.onmessage?.({ data: JSON.stringify(data) } as MessageEvent);
    }
}

async function connect(provider: PolyboltWebSocketProvider, onPrice = vi.fn(), onHistory = vi.fn()) {
    provider.subscribe('btcusd', onPrice, onHistory);
    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1));
    const socket = FakeWebSocket.instances[0];
    socket.open();
    return { socket, onPrice, onHistory };
}

describe('PolyboltWebSocketProvider', () => {
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        FakeWebSocket.instances = [];
        fetchMock = vi.fn().mockImplementation(async () => Response.json({ success: true, data: credentials }));
        vi.stubGlobal('fetch', fetchMock);
        vi.stubGlobal('WebSocket', FakeWebSocket);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    test('authenticates with served credentials before subscribing to the price channel', async () => {
        const provider = new PolyboltWebSocketProvider();
        const { socket } = await connect(provider);

        expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/polymarket\/polybolt-credentials$/);
        expect(socket.url).toBe(POLYMARKET_POLYBOLT_WS_URL);
        expect(socket.sent).toEqual([{ op: 'auth', rid: 'auth', auth: credentials }]);

        socket.receive({ op: 'authed', rid: 'auth' });
        expect(socket.sent[1]).toEqual({
            op: 'subscribe',
            rid: 'subscribe',
            subscriptions: [{ channel: 'price.crypto', filter: { symbol: 'btcusd' } }],
        });
        provider.close();
    });

    test('forwards the snapshot as history and live updates as prices', async () => {
        const provider = new PolyboltWebSocketProvider();
        const { socket, onPrice, onHistory } = await connect(provider);
        socket.receive({ op: 'authed', rid: 'auth' });

        socket.receive({
            v: 1,
            channel: 'price.crypto',
            seq: 1,
            ts: 3000,
            snapshot: true,
            payload: {
                data: [
                    { timestamp: 1000, value: 100.1, full_accuracy_value: '100.123' },
                    { timestamp: 2000, value: 0 },
                ],
            },
        });
        expect(onHistory).toHaveBeenCalledWith([{ price: 100.123, timestamp: 1000 }]);
        expect(onPrice).toHaveBeenLastCalledWith(100.123, 1000);

        socket.receive({
            v: 1,
            channel: 'price.crypto',
            seq: 2,
            ts: 4000,
            payload: {
                symbol: 'btcusd',
                timestamp: 4000,
                value: 101,
                full_accuracy_value: '101.5',
                source: 'chainlink',
            },
        });
        expect(onPrice).toHaveBeenLastCalledWith(101.5, 4000);
        provider.close();
    });

    test('reconnects with fresh credentials when the server rejects the current ones', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const provider = new PolyboltWebSocketProvider();
        const { socket } = await connect(provider);

        socket.receive({ op: 'error', rid: 'auth', code: 'auth_invalid' });
        expect(socket.readyState).toBe(3);

        await vi.advanceTimersByTimeAsync(3000);
        await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2));
        expect(fetchMock).toHaveBeenCalledTimes(2);
        provider.close();
    });

    test('does not reconnect after close()', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const provider = new PolyboltWebSocketProvider();
        await connect(provider);

        provider.close();
        await vi.advanceTimersByTimeAsync(20_000);
        expect(FakeWebSocket.instances).toHaveLength(1);
    });
});
