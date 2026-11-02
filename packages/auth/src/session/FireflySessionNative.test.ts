import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

const bridge = vi.hoisted(() => ({ request: vi.fn(), on: vi.fn() }));

vi.mock('@dimensiondev/native-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/native-bridge')>()),
    nativeBridgeProvider: { supported: true, request: bridge.request, on: bridge.on },
}));

/** Fresh module state per test: the iOS ready wait is cached at module level. */
async function createClient() {
    vi.resetModules();
    const { FireflyAuthClient } = await import('#/FireflyAuthClient.js');
    // `legacy` policy: the host owns token freshness, so every read goes through `getAuthorization`.
    return new FireflyAuthClient({ mode: 'native', policy: 'legacy' });
}

const NEVER = new Promise<never>(() => {});

// Pay the cold transform once here, not inside the first test's 5s timeout (flaky on busy CI).
beforeAll(async () => {
    await import('#/FireflyAuthClient.js');
});

beforeEach(() => {
    vi.useFakeTimers();
    bridge.request.mockReset();
    bridge.on.mockReset().mockReturnValue(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

test('returns the token the host replies with', async () => {
    bridge.request.mockResolvedValue('token-a');
    const client = await createClient();

    await expect(client.getAccessToken()).resolves.toBe('token-a');
});

test('reads the token out of an object reply', async () => {
    bridge.request.mockResolvedValue({ accessToken: 'token-b' });
    const client = await createClient();

    await expect(client.getAccessToken()).resolves.toBe('token-b');
});

test.each(['undefined', 'null', '  ', '', {}, { token: 'null' }])('treats %j as signed out', async (reply) => {
    bridge.request.mockResolvedValue(reply);
    const client = await createClient();

    await expect(client.getAccessToken()).resolves.toBeNull();
});

test('retries once when the host does not answer in time', async () => {
    bridge.request.mockReturnValueOnce(NEVER).mockResolvedValueOnce('token-c');
    const client = await createClient();

    const token = client.getAccessToken();
    await vi.advanceTimersByTimeAsync(5_000 + 300);

    await expect(token).resolves.toBe('token-c');
    expect(bridge.request).toHaveBeenCalledTimes(2);
});

test('gives up after the retry also times out', async () => {
    bridge.request.mockReturnValue(NEVER);
    const client = await createClient();

    const token = client.getAccessToken();
    await vi.advanceTimersByTimeAsync(5_000 + 300 + 5_000);

    await expect(token).resolves.toBeNull();
    expect(bridge.request).toHaveBeenCalledTimes(2);
});

test('does not retry an error the host replied with', async () => {
    bridge.request.mockRejectedValue('not logged in');
    const client = await createClient();

    await expect(client.getAccessToken()).resolves.toBeNull();
    expect(bridge.request).toHaveBeenCalledTimes(1);
});

test('does not wait for the load event outside iOS', async () => {
    bridge.request.mockResolvedValue('token-d');
    const client = await createClient();

    await client.getAccessToken();

    expect(bridge.on).not.toHaveBeenCalled();
});

test('on iOS, holds the first request until the webview has finished loading', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    let onLoaded!: () => void;
    bridge.on.mockImplementation((_event: string, listener: () => void) => {
        onLoaded = listener;
        return () => {};
    });
    bridge.request.mockResolvedValue('token-e');
    const client = await createClient();

    const token = client.getAccessToken();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(bridge.request).not.toHaveBeenCalled();

    onLoaded();
    await expect(token).resolves.toBe('token-e');
    expect(bridge.request).toHaveBeenCalledTimes(1);
});

test('on iOS, stops waiting for a load event that never comes, and only waits once', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    bridge.request.mockResolvedValueOnce(null).mockResolvedValueOnce('token-f');
    const client = await createClient();

    const first = client.getAccessToken();
    await vi.advanceTimersByTimeAsync(1_500);
    await expect(first).resolves.toBeNull();
    expect(bridge.request).toHaveBeenCalledTimes(1);

    // The second read is not held back by another wait.
    await expect(client.getAccessToken()).resolves.toBe('token-f');
    expect(bridge.on).toHaveBeenCalledTimes(1);
});
