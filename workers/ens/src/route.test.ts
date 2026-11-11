import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import app from '#/index.js';

const VICTIM = '0x1111111111111111111111111111111111111111';
const ATTACKER = '0x2222222222222222222222222222222222222222';

function memoryKv() {
    const store = new Map<string, { value: string; ttl?: number }>();
    return {
        store,
        async get(key: string, type?: string) {
            const entry = store.get(key);
            if (!entry) return null;
            return type === 'json' ? JSON.parse(entry.value) : entry.value;
        },
        async put(key: string, value: string, options?: { expirationTtl?: number }) {
            store.set(key, { value, ttl: options?.expirationTtl });
        },
    };
}

/** Stub the Firefly ENS API: name → address, and address → reverse record. */
function stubFirefly(names: Record<string, string>, reverse: Record<string, string>) {
    vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
            if (url.pathname.endsWith('/addressByName')) {
                const address = names[url.searchParams.get('name') ?? ''];
                return Response.json({ code: 0, data: address ? { resolved_address: address } : null });
            }
            const { addresses } = JSON.parse(String(init?.body)) as { addresses: string[] };
            const record = reverse[addresses[0].toLowerCase()];
            return Response.json({
                code: 0,
                data: record ? [{ address: addresses[0], domains: [record], reverseRecord: record }] : [],
            });
        }),
    );
}

let kv: ReturnType<typeof memoryKv>;

async function get(path: string) {
    const response = await app.request(path, {}, { ENS_CACHE: kv, KV: kv });
    return (await response.json()) as { data: { address: string | null; domain: string | null } };
}

beforeEach(() => {
    kv = memoryKv();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('GET /ens/lookup', () => {
    it('caches the forward answer for minutes, not a month', async () => {
        stubFirefly({ 'alice.eth': VICTIM }, {});

        const { data } = await get('/ens/lookup?domain=alice.eth');

        expect(data.address).toBe(VICTIM);
        expect([...kv.store.entries()]).toEqual([['ens:2:forward:alice.eth', expect.objectContaining({ ttl: 300 })]]);
    });

    it('does not overwrite the primary name of the address it resolves to', async () => {
        stubFirefly({ 'victim.eth': VICTIM, 'evil.eth': VICTIM }, { [VICTIM]: 'victim.eth' });

        await get('/ens/lookup?domain=evil.eth');
        const { data } = await get(`/ens/reverse?address=${VICTIM}`);

        expect(data.domain).toBe('victim.eth');
    });
});

describe('GET /ens/reverse', () => {
    it('drops a reverse record that does not resolve back to the address', async () => {
        stubFirefly({ 'victim.eth': VICTIM }, { [ATTACKER]: 'victim.eth' });

        const { data } = await get(`/ens/reverse?address=${ATTACKER}`);

        expect(data.domain).toBeNull();
        expect(kv.store.size).toBe(0);
    });

    it('never writes a forward entry, so a later lookup asks the API', async () => {
        stubFirefly({ 'victim.eth': VICTIM }, { [VICTIM]: 'victim.eth' });

        await get(`/ens/reverse?address=${VICTIM}`);

        expect([...kv.store.keys()]).toEqual([`ens:2:reverse:${VICTIM}`]);
    });

    it('keys the reverse entry by the lowercased address', async () => {
        const mixed = '0xAbCdEf0000000000000000000000000000000001';
        stubFirefly({ 'bob.eth': mixed.toLowerCase() }, { [mixed.toLowerCase()]: 'bob.eth' });

        const { data } = await get(`/ens/reverse?address=${mixed}`);

        expect(data.domain).toBe('bob.eth');
        expect([...kv.store.keys()]).toEqual([`ens:2:reverse:${mixed.toLowerCase()}`]);
    });
});
