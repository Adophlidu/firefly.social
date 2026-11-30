import { beforeEach, expect, test, vi } from 'vitest';

const getSession = vi.hoisted(() => vi.fn());
vi.mock('next-auth/react', () => ({ getSession }));

beforeEach(() => {
    vi.resetModules();
    getSession.mockReset();
});

async function load() {
    return (await import('#/helpers/getBootSession.js')).getBootSession;
}

test('fetches the session once for every caller', async () => {
    getSession.mockResolvedValue({ user: { id: '1' } });
    const getBootSession = await load();

    const [a, b] = await Promise.all([getBootSession(), getBootSession()]);
    const c = await getBootSession();

    expect(getSession).toHaveBeenCalledOnce();
    expect(a).toEqual({ user: { id: '1' } });
    expect(b).toBe(a);
    expect(c).toBe(a);
});

test('retries after a failed fetch', async () => {
    getSession.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
    const getBootSession = await load();

    await expect(getBootSession()).rejects.toThrow('offline');
    await expect(getBootSession()).resolves.toBeNull();
    expect(getSession).toHaveBeenCalledTimes(2);
});
