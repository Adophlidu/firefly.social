import { describe, expect, test } from 'vitest';

import {
    resolveLtp1NativeCoinGeckoId,
    resolveLtp1TokenAsset,
    resolveLtp1TokenPageAssets,
} from '#/helpers/ltp1/assets.js';
import { resolveLtp1EvmNativeAsset, resolveLtp1EvmNativeChainId } from '#/helpers/ltp1/interop.js';
import { buildLtp1TokenTags } from '#/helpers/ltp1/producers/token.js';
import { LTP1_BITCOIN_NETWORK, ltp1AssetDigestTag } from '#/helpers/ltp1/protocol.js';

const ETH_PLACEHOLDER = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const PEPE_ADDRESS = '0x6982508145454ce325ddbe47a25d4ec3d2311933';
const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('resolveLtp1NativeCoinGeckoId', () => {
    test('maps the registry natives back to their CoinGecko ids', () => {
        expect(resolveLtp1NativeCoinGeckoId('eip155:1/slip44:60')).toBe('ethereum');
        expect(resolveLtp1NativeCoinGeckoId(`${LTP1_BITCOIN_NETWORK}/slip44:0`)).toBe('bitcoin');
        expect(resolveLtp1NativeCoinGeckoId('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/slip44:501')).toBe('solana');
    });

    test('anything else is null', () => {
        expect(resolveLtp1NativeCoinGeckoId('eip155:8453/slip44:60')).toBeNull();
        expect(resolveLtp1NativeCoinGeckoId('eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48')).toBeNull();
    });
});

describe('resolveLtp1TokenAsset', () => {
    test('null without a token, an id, or a name', () => {
        expect(resolveLtp1TokenAsset({ token: null })).toBeNull();
        expect(resolveLtp1TokenAsset({ token: { name: 'X', symbol: 'X' } as never })).toBeNull();
    });

    test('native registry: ETH placeholder 0xeee… resolves slip44, never as an ERC-20', () => {
        const asset = resolveLtp1TokenAsset({
            token: {
                id: 'ethereum',
                name: 'Ethereum',
                symbol: 'ETH',
                chainId: 1,
                address: ETH_PLACEHOLDER,
            },
        });
        expect(asset).toEqual({
            assetId: 'eip155:1/slip44:60',
            network: 'eip155:1',
            kind: 'native',
            standard: 'slip44',
            name: 'Ether',
            symbol: 'ETH',
            decimals: 18,
        });
    });

    test('bitcoin resolves without any chain/address (id-based native)', () => {
        const asset = resolveLtp1TokenAsset({ token: { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' } });
        expect(asset).toMatchObject({ assetId: `${LTP1_BITCOIN_NETWORK}/slip44:0`, kind: 'native', decimals: 8 });
    });

    test('a native id with an explicit contract param resolves the CONTRACT, not the native', () => {
        const asset = resolveLtp1TokenAsset({
            token: {
                id: 'ethereum',
                name: 'Ethereum',
                symbol: 'ETH',
                chainId: 1,
                address: PEPE_ADDRESS,
                platform_info: [
                    { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
                ],
            },
        });
        expect(asset).toMatchObject({ assetId: `eip155:1/erc20:${PEPE_ADDRESS}`, kind: 'fungible-token' });
    });

    test('EVM contract: lowercase assetId, decimals from the matching platform_info entry', () => {
        const asset = resolveLtp1TokenAsset({
            token: {
                id: 'pepe',
                name: 'Pepe',
                symbol: 'PEPE',
                chainId: 1,
                address: PEPE_ADDRESS.toUpperCase(), // checksummed input
                platform_info: [
                    { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
                    { chain_name: 'base', token_address: PEPE_ADDRESS, decimals: 6, swap: 1, chain_id: 8453 },
                ],
            },
        });
        expect(asset).toEqual({
            assetId: `eip155:1/erc20:${PEPE_ADDRESS}`,
            network: 'eip155:1',
            kind: 'fungible-token',
            standard: 'erc20',
            name: 'Pepe',
            symbol: 'PEPE',
            decimals: 18,
        });
    });

    test('the ?chainId=&address= switcher params win over the token fields', () => {
        const token = {
            id: 'pepe',
            name: 'Pepe',
            symbol: 'PEPE',
            chainId: 1,
            address: PEPE_ADDRESS,
            platform_info: [
                { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
                { chain_name: 'base', token_address: PEPE_ADDRESS, decimals: 6, swap: 1, chain_id: 8453 },
            ],
        };
        expect(resolveLtp1TokenAsset({ token, chainId: 8453, address: PEPE_ADDRESS })).toMatchObject({
            assetId: `eip155:8453/erc20:${PEPE_ADDRESS}`,
            decimals: 6,
        });
    });

    test('Solana mint resolves with Base58 casing preserved', () => {
        const asset = resolveLtp1TokenAsset({
            token: {
                id: 'bonk',
                name: 'Bonk',
                symbol: 'BONK',
                chainId: 101,
                address: BONK_MINT,
                platform_info: [
                    { chain_name: 'solana', token_address: BONK_MINT, decimals: 5, swap: 1, chain_id: 101 },
                ],
            },
        });
        expect(asset).toMatchObject({
            assetId: `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/token:${BONK_MINT}`,
            // spec §4.1: the context network is the bare `solana` marker, not the CAIP-2 id
            network: 'solana',
            standard: 'spl-token',
            decimals: 5,
        });
    });

    test('cex coins (no chain/address, no platform_info) resolve to null', () => {
        expect(resolveLtp1TokenAsset({ token: { id: 'binancecoin', name: 'BNB', symbol: 'BNB' } })).toBeNull();
    });

    test('a contract with no matching platform_info entry (decimals unknown) resolves to null', () => {
        expect(
            resolveLtp1TokenAsset({
                token: {
                    id: 'pepe',
                    name: 'Pepe',
                    symbol: 'PEPE',
                    chainId: 1,
                    address: PEPE_ADDRESS,
                    platform_info: [], // nothing matches → decimals would be a guess
                },
            }),
        ).toBeNull();
    });

    test('an invalid contract address never becomes an assetId', () => {
        expect(
            resolveLtp1TokenAsset({
                token: {
                    id: 'fake',
                    name: 'Fake',
                    symbol: 'FAKE',
                    chainId: 1,
                    address: '0x123', // not an address
                    platform_info: [
                        { chain_name: 'ethereum', token_address: '0x123', decimals: 18, swap: 1, chain_id: 1 },
                    ],
                },
            }),
        ).toBeNull();
    });
});

describe('resolveLtp1EvmNativeAsset', () => {
    test("an EVM chain's native coin is slip44:60 with the chain's own name, symbol and decimals", () => {
        expect(resolveLtp1EvmNativeAsset(56)).toEqual({
            assetId: 'eip155:56/slip44:60',
            network: 'eip155:56',
            kind: 'native',
            standard: 'slip44',
            name: 'BNB',
            symbol: 'BNB',
            decimals: 18,
        });
        expect(resolveLtp1EvmNativeAsset(137)).toMatchObject({ assetId: 'eip155:137/slip44:60', symbol: 'POL' });
        expect(resolveLtp1EvmNativeAsset(8453)).toMatchObject({ assetId: 'eip155:8453/slip44:60', symbol: 'ETH' });
    });

    test('chains web does not know resolve to null', () => {
        expect(resolveLtp1EvmNativeAsset(5042)).toBeNull(); // Arc
        expect(resolveLtp1EvmNativeAsset(0)).toBeNull();
        expect(resolveLtp1EvmNativeAsset(101)).toBeNull(); // Solana's CoinGecko chain id
    });

    test('resolveLtp1EvmNativeChainId reads the chain back from EVM natives only', () => {
        expect(resolveLtp1EvmNativeChainId('eip155:56/slip44:60')).toBe(56);
        expect(resolveLtp1EvmNativeChainId(`${LTP1_BITCOIN_NETWORK}/slip44:0`)).toBeNull();
        expect(resolveLtp1EvmNativeChainId(`eip155:1/erc20:${PEPE_ADDRESS}`)).toBeNull();
    });
});

describe('resolveLtp1TokenPageAssets (backend single_token shapes, 2026-11-26)', () => {
    const entry = (chain_id: number, token_address: string, decimals: number) => ({
        chain_name: String(chain_id),
        token_address,
        decimals,
        swap: 1,
        chain_id,
    });
    const USDC_MAINNET = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
    const USDC_BASE = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
    const USDC_SOLANA = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
    const ethereum = {
        id: 'ethereum',
        name: 'Ethereum',
        symbol: 'ETH',
        chainId: 1,
        address: '',
        // 169 (Manta) and 288 (Boba) are unknown to web's chain metadata.
        platform_info: [
            entry(1, '', 18),
            entry(10, '', 18),
            entry(169, '', 18),
            entry(288, '', 18),
            entry(8453, '', 18),
        ],
    };
    const binancecoin = {
        id: 'binancecoin',
        name: 'BNB',
        symbol: 'BNB',
        chainId: 56,
        address: '',
        platform_info: [entry(56, '', 18), entry(1, '0xB8c77482e45F1F44dE1745F52C74426C631bDD52', 18)],
    };
    const usdc = {
        id: 'usd-coin',
        name: 'USDC',
        symbol: 'USDC',
        chainId: 5042, // Arc: USDC is the gas token there, but web does not know the chain
        address: '',
        platform_info: [
            entry(5042, '', 18),
            entry(1, USDC_MAINNET, 6),
            entry(5042, '0x3600000000000000000000000000000000000000', 6),
            entry(8453, USDC_BASE, 6),
            entry(101, USDC_SOLANA, 6),
            entry(1337, '0x6d1e7cde53ba9467b783cb7c530ce054', 8), // not an address
        ],
    };

    test('a coin-id page without a chain of its own still publishes about the native coin', () => {
        // The token worker returns no chainId/address for `/token/cex/<coin id>`.
        const { chainId: _chainId, address: _address, ...bnb } = binancecoin;
        expect(resolveLtp1TokenPageAssets({ token: bnb })?.asset.assetId).toBe('eip155:56/slip44:60');

        const { chainId: _ethChainId, address: _ethAddress, ...eth } = ethereum;
        expect(resolveLtp1TokenPageAssets({ token: eth })?.asset.assetId).toBe('eip155:1/slip44:60');

        const { chainId: _usdcChainId, address: _usdcAddress, ...usdcCoin } = usdc;
        expect(resolveLtp1TokenPageAssets({ token: usdcCoin })?.asset.assetId).toBe(
            `eip155:1/erc20:${USDC_MAINNET.toLowerCase()}`,
        );
    });

    test('BNB default page: publishes about BSC BNB, lists the mainnet ERC-20 too', () => {
        const page = resolveLtp1TokenPageAssets({ token: binancecoin })!;
        expect(page.asset).toMatchObject({ assetId: 'eip155:56/slip44:60', name: 'BNB', symbol: 'BNB', decimals: 18 });
        expect(page.assets.map((asset) => asset.assetId)).toEqual([
            'eip155:56/slip44:60',
            'eip155:1/erc20:0xb8c77482e45f1f44de1745f52c74426c631bdd52',
        ]);
    });

    test('ETH default page: mainnet ETH exactly as before (published tags unchanged), plus every known L2', async () => {
        const page = resolveLtp1TokenPageAssets({ token: ethereum })!;
        const registryEther = resolveLtp1TokenAsset({ token: { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' } })!;
        expect(page.asset).toEqual({
            assetId: 'eip155:1/slip44:60',
            network: 'eip155:1',
            kind: 'native',
            standard: 'slip44',
            name: 'Ether',
            symbol: 'ETH',
            decimals: 18,
        });
        expect(page.asset).toEqual(registryEther);
        const digestTag = await ltp1AssetDigestTag(page.asset.assetId);
        expect(buildLtp1TokenTags(page.asset, digestTag)).toEqual(buildLtp1TokenTags(registryEther, digestTag));
        expect(page.assets.map((asset) => asset.assetId)).toEqual([
            'eip155:1/slip44:60',
            'eip155:10/slip44:60',
            'eip155:8453/slip44:60',
        ]);
    });

    test('ETH with the switcher on Base: Base ETH only, not mainnet ETH', () => {
        const page = resolveLtp1TokenPageAssets({ token: ethereum, chainId: 8453, address: ETH_PLACEHOLDER })!;
        expect(page.asset).toMatchObject({ assetId: 'eip155:8453/slip44:60', network: 'eip155:8453', symbol: 'ETH' });
        expect(page.assets).toEqual([page.asset]);
        // An empty address param selects the native entry as well.
        expect(resolveLtp1TokenAsset({ token: ethereum, chainId: 10, address: '' })?.assetId).toBe(
            'eip155:10/slip44:60',
        );
    });

    test('ETH switcher on mainnet resolves the same asset as before', () => {
        expect(resolveLtp1TokenAsset({ token: ethereum, chainId: 1, address: ETH_PLACEHOLDER })).toEqual(
            resolveLtp1TokenAsset({ token: { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' } }),
        );
    });

    test('USDC default page: publishes about mainnet USDC (Arc native is unknown), lists every resolvable chain', () => {
        const page = resolveLtp1TokenPageAssets({ token: usdc })!;
        expect(page.asset).toMatchObject({ assetId: `eip155:1/erc20:${USDC_MAINNET}`, decimals: 6 });
        expect(page.assets.map((asset) => asset.assetId)).toEqual([
            `eip155:1/erc20:${USDC_MAINNET}`,
            'eip155:5042/erc20:0x3600000000000000000000000000000000000000',
            `eip155:8453/erc20:${USDC_BASE}`,
            `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/token:${USDC_SOLANA}`,
        ]);
    });

    test('USDC with the switcher on mainnet narrows to that contract', () => {
        const page = resolveLtp1TokenPageAssets({ token: usdc, chainId: 1, address: USDC_MAINNET.toUpperCase() })!;
        expect(page.assets.map((asset) => asset.assetId)).toEqual([`eip155:1/erc20:${USDC_MAINNET}`]);
    });

    test('unknown chain or no resolvable entry: null (the tab stays hidden)', () => {
        expect(resolveLtp1TokenPageAssets({ token: usdc, chainId: 5042, address: '' })).toBeNull();
        expect(resolveLtp1TokenPageAssets({ token: ethereum, chainId: 169, address: ETH_PLACEHOLDER })).toBeNull();
        expect(
            resolveLtp1TokenPageAssets({
                token: {
                    id: 'arc-only',
                    name: 'Arc only',
                    symbol: 'ARC',
                    chainId: 5042,
                    platform_info: [entry(5042, '', 18)],
                },
            }),
        ).toBeNull();
        // The switcher names a chain the coin is not on.
        expect(resolveLtp1TokenPageAssets({ token: binancecoin, chainId: 8453, address: '' })).toBeNull();
    });

    test("a coin without an address is a chain's native coin only when the symbols agree", () => {
        expect(
            resolveLtp1TokenPageAssets({
                token: {
                    id: 'not-bnb',
                    name: 'Not BNB',
                    symbol: 'NOTBNB',
                    chainId: 56,
                    platform_info: [entry(56, '', 18)],
                },
            }),
        ).toBeNull();
        // Decimals disagreeing with the chain's native coin are not that coin either.
        expect(
            resolveLtp1TokenPageAssets({
                token: { ...binancecoin, platform_info: [entry(56, '', 8)] },
            }),
        ).toBeNull();
    });

    test('Bitcoin and Solana keep their registry ids', () => {
        expect(
            resolveLtp1TokenPageAssets({ token: { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' } })?.assets,
        ).toEqual([expect.objectContaining({ assetId: `${LTP1_BITCOIN_NETWORK}/slip44:0` })]);
        const solana = {
            id: 'solana',
            name: 'Solana',
            symbol: 'SOL',
            chainId: 101,
            address: '',
            platform_info: [entry(101, '', 9)],
        };
        expect(resolveLtp1TokenPageAssets({ token: solana })?.assets).toEqual([
            expect.objectContaining({
                assetId: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/slip44:501',
                network: 'solana',
            }),
        ]);
    });

    test('a contract coin publishes about mainnet when it has a mainnet entry', () => {
        const pepe = {
            id: 'pepe',
            name: 'Pepe',
            symbol: 'PEPE',
            chainId: 56,
            address: '0x25d887ce7a35172c62febfd67a1856f20faebb00',
            platform_info: [entry(56, '0x25d887ce7a35172c62febfd67a1856f20faebb00', 18), entry(1, PEPE_ADDRESS, 18)],
        };
        expect(resolveLtp1TokenAsset({ token: pepe })?.assetId).toBe(`eip155:1/erc20:${PEPE_ADDRESS}`);
        // Without a mainnet entry, the backend's default chain wins over list order.
        expect(
            resolveLtp1TokenAsset({
                token: { ...pepe, platform_info: [entry(8453, PEPE_ADDRESS, 18), pepe.platform_info[0]] },
            })?.assetId,
        ).toBe('eip155:56/erc20:0x25d887ce7a35172c62febfd67a1856f20faebb00');
    });
});
