import { describe, expect, it } from 'vitest';

import { ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '#/constants.js';
import { parseCAIP10 } from '#/utils/parseCAIP10.js';
import { parseCAIP19 } from '#/utils/parseCAIP19.js';

const VITALIK = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045';
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';

describe('parseCAIP10', () => {
    it('parses a supported eip155 account', () => {
        expect(parseCAIP10(`eip155:8453:${VITALIK}`)).toEqual({ chainId: 8453, address: VITALIK, parameters: [] });
    });

    it('keeps trailing segments as parameters', () => {
        expect(parseCAIP10(`eip155:1:${VITALIK}:foo:bar`).parameters).toEqual(['foo', 'bar']);
    });

    it('returns an undefined address when it is not a valid EVM address', () => {
        expect(parseCAIP10('eip155:1:not-an-address').address).toBeUndefined();
    });

    it('rejects non-eip155 namespaces', () => {
        expect(() => parseCAIP10(`solana:mainnet:${VITALIK}`)).toThrow('Invalid CAIP10 identifier');
    });

    it.each(['0', '-1', 'abc'])('rejects invalid chain id %j', (chainId) => {
        expect(() => parseCAIP10(`eip155:${chainId}:${VITALIK}`)).toThrow('Invalid chain ID');
    });

    it('rejects chains outside the Frame v1 list', () => {
        expect(() => parseCAIP10(`eip155:56:${VITALIK}`)).toThrow('Unsupported chain ID');
    });
});

describe('parseCAIP19', () => {
    it('parses an erc20 asset', () => {
        expect(parseCAIP19(`eip155:1/erc20:${USDC}`)).toEqual({
            chainNamespace: 'eip155',
            chainReference: '1',
            namespace: 'erc20',
            reference: USDC,
            tokenId: undefined,
        });
    });

    it('parses an NFT with a token id', () => {
        expect(parseCAIP19(`eip155:1/erc721:${VITALIK}/42`)).toMatchObject({
            namespace: 'erc721',
            reference: VITALIK,
            tokenId: '42',
        });
    });

    it('maps "native" to the chain zero address', () => {
        expect(parseCAIP19('eip155:1/native').reference).toBe(ETH_ZERO_ADDRESS);
        expect(parseCAIP19('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/native').reference).toBe(SOL_ZERO_ADDRESS);
    });

    it('leaves the reference empty for an unknown bare namespace', () => {
        expect(parseCAIP19('cosmos:cosmoshub-4/native').reference).toBe('');
        expect(parseCAIP19('eip155:1/other').reference).toBe('');
    });

    it.each([
        ['', 'Invalid assetId'],
        ['eip155:1', 'must have 2 or 3 parts'],
        ['a/b/c/d', 'must have 2 or 3 parts'],
        ['/erc20:0x1', 'chainId and assetPart are required'],
        ['eip155/erc20:0x1', 'must be namespace:reference'],
        [':1/erc20:0x1', 'namespace and reference are required'],
        ['eip155:1/erc20:', 'Invalid asset format'],
    ])('rejects %j', (assetId, message) => {
        expect(() => parseCAIP19(assetId)).toThrow(message);
    });
});
