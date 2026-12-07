import { encodeAbiParameters } from 'viem';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import app from '#/index.js';

const VICTIM = '0x1111111111111111111111111111111111111111';
const ATTACKER = '0x2222222222222222222222222222222222222222';
const RESOLVER = '0x3333333333333333333333333333333333333333';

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

/** Stub Ethereum RPC nodes: host → resolved address, or `null` for a node that is down. */
function stubRpc(nodes: Record<string, `0x${string}` | null>) {
    const hosts: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const request = new Request(input, init);
            const { host } = new URL(request.url);
            hosts.push(host);
            const address = nodes[host];
            if (!address) return new Response('down', { status: 503 });
            const { id } = (await request.json()) as { id: number };
            const record = encodeAbiParameters([{ type: 'address' }], [address]);
            const result = encodeAbiParameters([{ type: 'bytes' }, { type: 'address' }], [record, RESOLVER]);
            return Response.json({ jsonrpc: '2.0', id, result });
        }),
    );
    return hosts;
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

describe('GET /ens/lookup/realtime', () => {
    const path = '/ens/lookup/realtime?domain=alice.eth';
    const REALTIME_RATE_LIMITER = { limit: async () => ({ success: true }) };

    it('reads the chain and ignores a cached forward answer', async () => {
        await kv.put('ens:2:forward:alice.eth', JSON.stringify({ address: ATTACKER, domain: 'alice.eth' }));
        const hosts = stubRpc({ 'ethereum-rpc.publicnode.com': VICTIM });

        const response = await app.request(path, {}, { ENS_CACHE: kv, KV: kv, REALTIME_RATE_LIMITER });

        expect(await response.json()).toEqual({
            success: true,
            data: { address: VICTIM, domain: 'alice.eth', provider: 'rpc' },
        });
        expect(response.headers.get('cache-control')).toBe('no-store');
        expect(hosts).toEqual(['ethereum-rpc.publicnode.com']);
        expect(kv.store.size).toBe(1);
    });

    it('tries the configured RPC first, then the public nodes', async () => {
        const hosts = stubRpc({ 'rpc.example': null, 'ethereum-rpc.publicnode.com': VICTIM });

        const response = await app.request(
            path,
            {},
            { ETHEREUM_RPC_URL: 'https://rpc.example/secret-key', REALTIME_RATE_LIMITER },
        );

        expect(response.status).toBe(200);
        expect(hosts).toEqual(['rpc.example', 'ethereum-rpc.publicnode.com']);
    });

    it('fails without asking the Firefly index or leaking the RPC URL when every node is down', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const hosts = stubRpc({});

        const response = await app.request(
            path,
            {},
            { ETHEREUM_RPC_URL: 'https://rpc.example/secret-key', REALTIME_RATE_LIMITER },
        );

        expect(response.status).toBe(502);
        expect(response.headers.get('cache-control')).toBe('no-store');
        expect(await response.text()).not.toContain('secret-key');
        expect(JSON.stringify(log.mock.calls)).not.toContain('secret-key');
        expect(hosts).toEqual(['rpc.example', 'ethereum-rpc.publicnode.com', 'eth.drpc.org']);
        log.mockRestore();
    });

    it('rejects a name that ENS cannot normalize', async () => {
        const hosts = stubRpc({});

        const response = await app.request('/ens/lookup/realtime?domain=al%20ice.eth', {}, { REALTIME_RATE_LIMITER });

        expect(response.status).toBe(400);
        expect(hosts).toEqual([]);
    });

    it('answers 429 without an RPC call once the IP is over the limit', async () => {
        const hosts = stubRpc({ 'ethereum-rpc.publicnode.com': VICTIM });
        const limit = vi.fn(async () => ({ success: false }));

        const response = await app.request(
            path,
            { headers: { 'cf-connecting-ip': '203.0.113.1' } },
            { REALTIME_RATE_LIMITER: { limit } },
        );

        expect(response.status).toBe(429);
        expect(limit).toHaveBeenCalledWith({ key: '203.0.113.1' });
        expect(hosts).toEqual([]);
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
