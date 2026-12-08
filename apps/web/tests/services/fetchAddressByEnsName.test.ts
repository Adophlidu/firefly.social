import { EnsNameSource } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockLookup = vi.hoisted(() => vi.fn());
const mockSearchIdentity = vi.hoisted(() => vi.fn());

vi.mock('#/services/ens.js', () => ({
    lookup: mockLookup,
}));

vi.mock('#/providers/firefly/endpoint/searchIdentity.js', () => ({
    searchIdentity: mockSearchIdentity,
}));

import { fetchAddressByEnsName, resolveEnsNameSource } from '#/services/fetchAddressByEnsName.js';

const EVM_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const SOLANA_ADDRESS = '86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY';

describe('resolveEnsNameSource', () => {
    it.each([
        ['vitalik.eth', EnsNameSource.Eth],
        ['VITALIK.ETH', EnsNameSource.Eth],
        ['jesse.base.eth', EnsNameSource.Base],
        ['alice.linea.eth', EnsNameSource.Linea],
        ['cz.bnb', EnsNameSource.Bnb],
        ['alice.arb', EnsNameSource.Arb],
        ['toly.sol', EnsNameSource.Sns],
        ['alice.skr', EnsNameSource.Skr],
    ])('maps %s to %s', (name, expected) => {
        expect(resolveEnsNameSource(name)).toBe(expected);
    });
});

describe('fetchAddressByEnsName', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        mockLookup.mockReset();
        mockSearchIdentity.mockReset();
    });

    it('resolves .eth via ensWorker first and lowercases EVM address', async () => {
        mockLookup.mockResolvedValueOnce(EVM_ADDRESS);
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        await expect(fetchAddressByEnsName('Vitalik.ETH')).resolves.toBe(EVM_ADDRESS.toLowerCase());
        expect(mockLookup).toHaveBeenCalledWith('vitalik.eth');
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('falls back to web3.bio when ensWorker returns null for .eth', async () => {
        mockLookup.mockResolvedValueOnce(null);
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(JSON.stringify([{ address: EVM_ADDRESS, identity: 'vitalik.eth', platform: 'ens' }]), {
                status: 200,
            }),
        );

        await expect(fetchAddressByEnsName('vitalik.eth')).resolves.toBe(EVM_ADDRESS.toLowerCase());
    });

    it('rethrows ensWorker failure if web3.bio returns 404 so outages are never cached as not found', async () => {
        mockLookup.mockRejectedValueOnce(new Error('ENS worker failed'));
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{"error":"Not Found"}', { status: 404 }));

        await expect(fetchAddressByEnsName('vitalik.eth')).rejects.toThrow('ENS worker failed');
    });

    it('resolves .bnb via web3.bio space_id', async () => {
        const bnbAddress = '0x082b3370974e3da99c6e3572a7fcbd2222f9a350';
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(JSON.stringify([{ address: bnbAddress, identity: 'cz.bnb', platform: 'space_id' }]), {
                status: 200,
            }),
        );

        await expect(fetchAddressByEnsName('cz.bnb')).resolves.toBe(bnbAddress);
        expect(mockLookup).not.toHaveBeenCalled();
    });

    it('resolves .sol via web3.bio and preserves Solana base58 casing', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(JSON.stringify([{ address: SOLANA_ADDRESS, identity: 'toly.sns', platform: 'sns' }]), {
                status: 200,
            }),
        );

        await expect(fetchAddressByEnsName('toly.sol')).resolves.toBe(SOLANA_ADDRESS);
    });

    it('resolves .base.eth via web3.bio basenames without calling ensWorker', async () => {
        const baseAddress = '0x2211d1d0020daea8039e46cf1367962070d77da9';
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(
                JSON.stringify([{ address: baseAddress, identity: 'jesse.base.eth', platform: 'basenames' }]),
                {
                    status: 200,
                },
            ),
        );

        await expect(fetchAddressByEnsName('jesse.base.eth')).resolves.toBe(baseAddress);
        expect(mockLookup).not.toHaveBeenCalled();
    });

    it('resolves .skr via Firefly searchIdentity', async () => {
        mockSearchIdentity.mockResolvedValueOnce({
            data: [{ skr: [{ hit: true, handle: 'alice.skr', resolved_address: SOLANA_ADDRESS }] }],
        });
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        await expect(fetchAddressByEnsName('alice.skr')).resolves.toBe(SOLANA_ADDRESS);
        expect(mockSearchIdentity).toHaveBeenCalledWith('alice.skr', { web3Platforms: [EnsNameSource.Skr] });
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('does not fall back to an unrelated record when neither platform nor identity matches', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(JSON.stringify([{ address: EVM_ADDRESS, identity: 'someone-else.eth', platform: 'ens' }]), {
                status: 200,
            }),
        );

        await expect(fetchAddressByEnsName('cz.bnb')).resolves.toBeNull();
    });

    it.each([
        ['another name on the same platform', { identity: 'hika.linea.eth', platform: 'linea' }],
        ['the same name on another platform', { identity: 'lineaofficial.linea.eth', platform: 'farcaster' }],
    ])('ignores %s', async (_, other) => {
        const address = '0x01d55d9f25e6d9bef8682cfc8964e85982416c01';
        const own = { address, identity: 'lineaofficial.linea.eth', platform: 'linea' };
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify([{ ...other, address: EVM_ADDRESS }, own])));
        await expect(fetchAddressByEnsName('lineaofficial.linea.eth')).resolves.toBe(address);

        fetchSpy.mockResolvedValueOnce(
            new Response(
                JSON.stringify([
                    { ...own, address: null },
                    { ...other, address: EVM_ADDRESS },
                ]),
            ),
        );
        await expect(fetchAddressByEnsName('lineaofficial.linea.eth')).resolves.toBeNull();
    });

    it('returns null on web3.bio 404 and throws on 429/5xx/network failures', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{"error":"Not Found"}', { status: 404 }));
        await expect(fetchAddressByEnsName('nonexistent.bnb')).resolves.toBeNull();

        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('Too Many Requests', { status: 429 }));
        await expect(fetchAddressByEnsName('cz.bnb')).rejects.toThrow('429');

        vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
        await expect(fetchAddressByEnsName('toly.sol')).rejects.toThrow('network down');
    });
});
