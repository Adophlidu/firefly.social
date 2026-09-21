import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { POLL_DELAYS_MS, pollAccessToken } from '#/internal/pollAccessToken.js';

const getAccessToken = vi.fn<() => Promise<string | null>>();
const client = { getAccessToken };

beforeEach(() => {
    vi.useFakeTimers();
    getAccessToken.mockReset();
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

/** A stand-in for `document` that lets a test fire `visibilitychange`. */
function stubDocument() {
    const listeners = new Set<() => void>();
    const doc = {
        visibilityState: 'visible',
        addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
        removeEventListener: vi.fn((_type: string, listener: () => void) => listeners.delete(listener)),
    };
    vi.stubGlobal('document', doc);
    return { doc, listeners, fire: () => listeners.forEach((listener) => listener()) };
}

test('reports the token once the session appears, then stops asking', async () => {
    getAccessToken.mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValue('token-a');
    const onToken = vi.fn();
    pollAccessToken(client, onToken);

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0]);
    expect(onToken).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[1]);
    expect(onToken).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[2]);

    expect(onToken).toHaveBeenCalledExactlyOnceWith('token-a');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(getAccessToken).toHaveBeenCalledTimes(3);
});

test('backs off up to the last delay and keeps that pace', async () => {
    getAccessToken.mockResolvedValue(null);
    pollAccessToken(client, vi.fn());

    for (const delay of POLL_DELAYS_MS) await vi.advanceTimersByTimeAsync(delay);
    expect(getAccessToken).toHaveBeenCalledTimes(POLL_DELAYS_MS.length);

    const last = POLL_DELAYS_MS.at(-1)!;
    await vi.advanceTimersByTimeAsync(last * 2);
    expect(getAccessToken).toHaveBeenCalledTimes(POLL_DELAYS_MS.length + 2);
});

test('keeps polling after a failed read', async () => {
    getAccessToken.mockRejectedValueOnce(new Error('bridge down')).mockResolvedValue('token-b');
    const onToken = vi.fn();
    pollAccessToken(client, onToken);

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0] + POLL_DELAYS_MS[1]);

    expect(onToken).toHaveBeenCalledExactlyOnceWith('token-b');
});

test('does not ask again before the first delay has passed', async () => {
    getAccessToken.mockResolvedValue(null);
    pollAccessToken(client, vi.fn());

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0] - 1);

    expect(getAccessToken).not.toHaveBeenCalled();
});

test('stops when told to, even with a read in flight', async () => {
    let answer!: (token: string | null) => void;
    getAccessToken.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const onToken = vi.fn();
    const stop = pollAccessToken(client, onToken);

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0]);
    stop();
    answer('token-c');
    await vi.advanceTimersByTimeAsync(60_000);

    expect(onToken).not.toHaveBeenCalled();
    expect(getAccessToken).toHaveBeenCalledTimes(1);
});

test('checks right away when the page becomes visible again, and restarts the backoff', async () => {
    const { fire } = stubDocument();
    getAccessToken.mockResolvedValue(null);
    pollAccessToken(client, vi.fn());

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0] + POLL_DELAYS_MS[1]);
    expect(getAccessToken).toHaveBeenCalledTimes(2);

    fire();
    await vi.advanceTimersByTimeAsync(0);
    expect(getAccessToken).toHaveBeenCalledTimes(3);

    // The delay after the visible check is the first one again, not the third.
    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0]);
    expect(getAccessToken).toHaveBeenCalledTimes(4);
});

test('ignores the page going hidden, and a change while a read is in flight', async () => {
    const { doc, fire } = stubDocument();
    getAccessToken.mockReturnValue(new Promise(() => {}));
    pollAccessToken(client, vi.fn());

    doc.visibilityState = 'hidden';
    fire();
    await vi.advanceTimersByTimeAsync(0);
    expect(getAccessToken).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(POLL_DELAYS_MS[0]);
    expect(getAccessToken).toHaveBeenCalledTimes(1);

    doc.visibilityState = 'visible';
    fire();
    await vi.advanceTimersByTimeAsync(0);
    expect(getAccessToken).toHaveBeenCalledTimes(1);
});

test('removes its visibility listener when stopped', () => {
    const { doc, listeners } = stubDocument();
    const stop = pollAccessToken(client, vi.fn());
    expect(listeners.size).toBe(1);

    stop();

    expect(listeners.size).toBe(0);
    expect(doc.removeEventListener).toHaveBeenCalledOnce();
});
