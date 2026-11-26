import { MetadataAttributeType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    buildLtp1PerpsCommentPayload,
    buildLtp1PerpsTags,
    buildLtp1TokenCommentPayload,
    buildLtp1TokenTags,
    FIREFLY_POSITION_ATTRIBUTE_KEY,
    fireflyPositionAttribute,
    isTokenPositionVisible,
    LTP1_BITCOIN_NETWORK,
    LTP1_CONTEXT_ATTRIBUTE_KEY,
    LTP1_MAX_TAG_BYTES,
    ltp1AssetDigestTag,
    ltp1NameTag,
    ltp1PerpsEntityTag,
    ltp1PerpsEnvelope,
    ltp1PerpsMarketId,
    ltp1PerpsRawEntityTag,
    ltp1SlugLabel,
    ltp1TickerTag,
    ltp1TokenEnvelope,
    LTP1_ROOT_TAG,
    readFireflyPosition,
    resolveLtp1EvmNativeAsset,
    resolveLtp1EvmNativeChainId,
    resolveLtp1NativeCoinGeckoId,
    resolveLtp1TokenAsset,
    resolveLtp1TokenPageAssets,
    type Ltp1PerpsPosition,
    type Ltp1TokenPosition,
} from '#/helpers/ltp1.js';

const ETH_PLACEHOLDER = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const PEPE_ADDRESS = '0x6982508145454ce325ddbe47a25d4ec3d2311933';
const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

/** `crypto.subtle` is async, so byte lengths are asserted through TextEncoder here. */
const utf8Bytes = (text: string) => new TextEncoder().encode(text).length;

describe('perps family (LTP-1 §8.9.5)', () => {
    test('entity digest tag hashes the canonical market id (live post 38chr90hd3fj33p42ds, asset 0 = BTC)', async () => {
        expect(await ltp1PerpsEntityTag(0)).toBe('ltp1/entity/xzittrbuu6hab2ym4tnyxoxwtwdmy4an');
        expect(await ltp1PerpsEntityTag(1)).not.toBe(await ltp1PerpsEntityTag(0));
    });

    test('HIP-3 markets get their own entity tag (global asset index, not the per-dex universe index)', async () => {
        // Dex 1 universe index 0 → global asset 110000; must not share BTC's (asset 0) feed.
        expect(ltp1PerpsMarketId(110000)).toBe('hyperliquid:mainnet:perp:110000');
        expect(await ltp1PerpsEntityTag(110000)).not.toBe(await ltp1PerpsEntityTag(0));
    });

    test('raw entity tag is the spec/Android `ltp1/entity/<coin>` form, null when the Lens filter would reject it', () => {
        expect(ltp1PerpsRawEntityTag('BTC')).toBe('ltp1/entity/BTC');
        expect(ltp1PerpsRawEntityTag('kPEPE')).toBe('ltp1/entity/kPEPE');
        expect(ltp1PerpsRawEntityTag('xyz:XYZ100')).toBeNull(); // `:` breaks to_tsquery
        expect(ltp1PerpsRawEntityTag('A B')).toBeNull();
        expect(ltp1PerpsRawEntityTag('A'.repeat(39))).toBeNull(); // 12 + 39 > 50 bytes
    });

    test("tag set: the §8.9.5 tags (raw coin entity, `hyperliquid` network) plus web's digest + `hyperliquid-mainnet`", async () => {
        expect(await buildLtp1PerpsTags(0, 'BTC')).toEqual([
            'ltp1',
            'ltp1/category/derivatives',
            'ltp1/category/derivatives/perpetuals',
            'ltp1/entity/BTC',
            'ltp1/entity/xzittrbuu6hab2ym4tnyxoxwtwdmy4an',
            'ltp1/network/hyperliquid',
            'ltp1/network/hyperliquid-mainnet',
            'ltp1/platform/hyperliquid',
            'ltp1/type/hyperliquid-perp-market',
        ]);
    });

    test('a HIP-3 coin keeps only the digest entity tag', async () => {
        const tags = await buildLtp1PerpsTags(110000, 'xyz:XYZ100');
        expect(tags.filter((tag) => tag.startsWith('ltp1/entity/'))).toEqual([await ltp1PerpsEntityTag(110000)]);
    });

    test('envelope keeps the §8.9.5 companion and repeats asset/market on the typed object for Android', () => {
        expect(ltp1PerpsEnvelope({ coin: 'BTC', assetIndex: 0 })).toEqual({
            version: '1.0',
            contexts: [
                {
                    type: 'hyperliquid-perp-market',
                    id: 'hyperliquid:mainnet:perp:0',
                    platform: 'hyperliquid',
                    categories: ['derivatives/perpetuals'],
                    asset: 0,
                    market: { name: 'BTC' },
                },
                { asset: 0, market: { name: 'BTC' } },
            ],
        });
    });
});

describe('asset digest (verified against published LTP-1 posts)', () => {
    test('BTC native → q2wnpihv… (live post 2e1cb1xzfzwsmn46jzt)', async () => {
        expect(await ltp1AssetDigestTag(`${LTP1_BITCOIN_NETWORK}/slip44:0`)).toBe(
            'ltp1/asset/q2wnpihv5g7kpnmozxryor5sao2l7vpr',
        );
    });

    test('ETH native → 5paurb32… (published asset example)', async () => {
        expect(await ltp1AssetDigestTag('eip155:1/slip44:60')).toBe('ltp1/asset/5paurb32b6ust5hvniypcqxjuuhpoukk');
    });

    test('Pepe erc20 → 43bqgqxi… (live post)', async () => {
        expect(await ltp1AssetDigestTag(`eip155:1/erc20:${PEPE_ADDRESS}`)).toBe(
            'ltp1/asset/43bqgqxibz3j2pjzgd736nbrur6mtmxg',
        );
    });

    test('output is always the 32-char unpadded lowercase Base32 form and deterministic', async () => {
        const tag = await ltp1AssetDigestTag('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/slip44:501');
        expect(tag).toMatch(/^ltp1\/asset\/[a-z2-7]{32}$/u);
        expect(await ltp1AssetDigestTag('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp/slip44:501')).toBe(tag);
    });
});

describe('label slugs (spec §4.2)', () => {
    test('NFKC → trim → collapse whitespace → lowercase → spaces to dashes', () => {
        expect(ltp1SlugLabel('USD Coin')).toBe('usd-coin');
        expect(ltp1SlugLabel('  USD   Coin ')).toBe('usd-coin');
        expect(ltp1SlugLabel('ＵＳＤ　Ｃｏｉｎ')).toBe('usd-coin'); // fullwidth NFKC
        expect(ltp1SlugLabel('Pepe')).toBe('pepe');
    });

    test('verified live label tags', () => {
        expect(ltp1NameTag('USD Coin')).toBe('ltp1/name/usd-coin');
        expect(ltp1NameTag('Pepe')).toBe('ltp1/name/pepe');
        expect(ltp1TickerTag('PEPE')).toBe('ltp1/ticker/pepe');
        expect(ltp1NameTag('Bitcoin')).toBe('ltp1/name/bitcoin');
        expect(ltp1TickerTag('BTC')).toBe('ltp1/ticker/btc');
    });

    test('truncates CJK labels on UTF-8 boundaries: 40-byte name budget fits 13 three-byte chars', () => {
        const tag = ltp1NameTag('令'.repeat(20)); // each 令 is 3 UTF-8 bytes
        expect(tag).toBe(`ltp1/name/${'令'.repeat(13)}`); // 39 bytes of label
        expect(utf8Bytes(tag)).toBeLessThanOrEqual(LTP1_MAX_TAG_BYTES);
        expect(utf8Bytes(tag)).toBe(10 + 39);
    });

    test('never splits a surrogate pair: emoji count as one 4-byte unit', () => {
        const tag = ltp1TickerTag('😀'.repeat(20)); // 4-byte emoji, 38-byte budget
        expect(tag).toBe(`ltp1/ticker/${'😀'.repeat(9)}`); // 36 bytes of label
        expect(utf8Bytes(tag)).toBe(12 + 36);
    });

    test('a label that truncates to nothing throws (no bare prefix tags)', () => {
        expect(() => ltp1NameTag(' ')).toThrow();
        expect(() => ltp1TickerTag('')).toThrow();
        expect(ltp1NameTag('令')).toBe('ltp1/name/令'); // a single CJK char fits
    });
});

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

describe('token family tags + envelope (verified against published posts)', () => {
    const bitcoin = resolveLtp1TokenAsset({ token: { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' } })!;
    const pepe = resolveLtp1TokenAsset({
        token: {
            id: 'pepe',
            name: 'Pepe',
            symbol: 'PEPE',
            chainId: 1,
            address: PEPE_ADDRESS,
            platform_info: [
                { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
            ],
        },
    })!;

    test('BTC native full sorted 9-tag set matches the live post', async () => {
        expect(buildLtp1TokenTags(bitcoin, await ltp1AssetDigestTag(bitcoin.assetId))).toEqual([
            'ltp1',
            'ltp1/asset/q2wnpihv5g7kpnmozxryor5sao2l7vpr',
            'ltp1/category/asset',
            'ltp1/category/asset/native',
            'ltp1/name/bitcoin',
            'ltp1/network/bitcoin-mainnet',
            'ltp1/ticker/btc',
            'ltp1/type/onchain-asset',
            'ltp1/type/onchain-asset/token',
        ]);
    });

    test('Pepe erc20 set carries the digest, network 1 and both label tags', async () => {
        expect(buildLtp1TokenTags(pepe, await ltp1AssetDigestTag(pepe.assetId))).toEqual([
            'ltp1',
            'ltp1/asset/43bqgqxibz3j2pjzgd736nbrur6mtmxg',
            'ltp1/category/asset',
            'ltp1/category/asset/fungible-token',
            'ltp1/name/pepe',
            'ltp1/network/1',
            'ltp1/ticker/pepe',
            'ltp1/type/onchain-asset',
            'ltp1/type/onchain-asset/token',
        ]);
    });

    test('envelope deep-equals the published onchain-asset context (no snapshot)', () => {
        expect(ltp1TokenEnvelope(bitcoin)).toEqual({
            version: '1.0',
            contexts: [
                {
                    type: 'onchain-asset',
                    id: 'bip122:000000000019d6689c085ae165831e93/slip44:0',
                    categories: ['asset/native'],
                    network: 'bip122:000000000019d6689c085ae165831e93',
                    data: {
                        asset: {
                            kind: 'native',
                            standard: 'slip44',
                            assetId: 'bip122:000000000019d6689c085ae165831e93/slip44:0',
                            name: 'Bitcoin',
                            symbol: 'BTC',
                            decimals: 8,
                        },
                    },
                },
            ],
        });
    });

    test('Solana USDC tag set matches the spec asset example (network tag `ltp1/network/solana`)', async () => {
        const usdcMint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
        const usdc = resolveLtp1TokenAsset({
            token: {
                id: 'usd-coin',
                name: 'USD Coin',
                symbol: 'USDC',
                chainId: 101,
                address: usdcMint,
                platform_info: [{ chain_name: 'solana', token_address: usdcMint, decimals: 6, swap: 1, chain_id: 101 }],
            },
        })!;
        expect(buildLtp1TokenTags(usdc, await ltp1AssetDigestTag(usdc.assetId))).toEqual([
            'ltp1',
            'ltp1/asset/og42y7pyjqtvkyvnchfaato7yvzb7ody',
            'ltp1/category/asset',
            'ltp1/category/asset/fungible-token',
            'ltp1/name/usd-coin',
            'ltp1/network/solana',
            'ltp1/ticker/usdc',
            'ltp1/type/onchain-asset',
            'ltp1/type/onchain-asset/token',
        ]);
    });
});

describe('firefly.position side channel', () => {
    const perps: Ltp1PerpsPosition = {
        schema: 1,
        kind: 'perps',
        coin: 'BTC',
        leverage: 40,
        side: 'long',
        usdValue: 50000,
    };
    const token: Ltp1TokenPosition = { schema: 1, kind: 'token', symbol: 'PEPE', amount: 12.5, usdValue: 0.05 };

    test('attribute is one JSON attribute under the firefly.position key', () => {
        const attribute = fireflyPositionAttribute(perps);
        expect(attribute).toEqual({
            key: FIREFLY_POSITION_ATTRIBUTE_KEY,
            type: MetadataAttributeType.JSON,
            value: JSON.stringify(perps),
        });
    });

    test('round-trips both position kinds through readFireflyPosition', () => {
        expect(readFireflyPosition([fireflyPositionAttribute(perps)])).toEqual(perps);
        expect(readFireflyPosition([fireflyPositionAttribute(token)])).toEqual(token);
    });

    test('reads by key only — Lens GraphQL attributes carry no type field', () => {
        const untyped = [
            {
                key: FIREFLY_POSITION_ATTRIBUTE_KEY,
                value: JSON.stringify(token),
            },
        ] as unknown as Parameters<typeof readFireflyPosition>[0];
        expect(readFireflyPosition(untyped)).toEqual(token);
    });

    test('returns null on malformed payloads: bad JSON, wrong schema, unknown kind, bad fields', () => {
        const withValue = (value: string) => [
            { key: FIREFLY_POSITION_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON as const, value },
        ];
        expect(readFireflyPosition(withValue('{not json'))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, schema: 2 })))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, kind: 'other' })))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ schema: 1, kind: 'perps' })))).toBeNull(); // missing fields
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, leverage: 'x40' })))).toBeNull(); // non-number
        expect(readFireflyPosition(withValue(JSON.stringify({ schema: 1, kind: 'token', symbol: 'PEPE' })))).toBeNull(); // missing amount/usdValue
        expect(readFireflyPosition(withValue(JSON.stringify([perps])))).toBeNull(); // array
    });

    test('returns null with no attribute, empty attributes, or null input', () => {
        expect(readFireflyPosition(undefined)).toBeNull();
        expect(readFireflyPosition(null)).toBeNull();
        expect(readFireflyPosition([])).toBeNull();
        expect(
            readFireflyPosition([{ key: 'ltp1.context', type: MetadataAttributeType.JSON, value: '{}' }]),
        ).toBeNull();
    });
});

describe('compose payloads', () => {
    const perps: Ltp1PerpsPosition = {
        schema: 1,
        kind: 'perps',
        coin: 'BTC',
        leverage: 40,
        side: 'long',
        usdValue: 50000,
    };
    const token: Ltp1TokenPosition = { schema: 1, kind: 'token', symbol: 'PEPE', amount: 12.5, usdValue: 0.05 };
    const pepeAsset = resolveLtp1TokenAsset({
        token: {
            id: 'pepe',
            name: 'Pepe',
            symbol: 'PEPE',
            chainId: 1,
            address: PEPE_ADDRESS,
            platform_info: [
                { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
            ],
        },
    })!;

    test('perps payload: tag set + ltp1.context envelope + firefly.position snapshot', async () => {
        const entityTag = await ltp1PerpsEntityTag(0);
        const payload = buildLtp1PerpsCommentPayload({ coin: 'BTC', assetIndex: 0, position: perps, entityTag });
        expect(payload.lpt1Tags).toEqual(await buildLtp1PerpsTags(0, 'BTC'));
        expect(payload.lpt1Attributes).toEqual([
            {
                key: LTP1_CONTEXT_ATTRIBUTE_KEY,
                type: MetadataAttributeType.JSON,
                value: JSON.stringify(ltp1PerpsEnvelope({ coin: 'BTC', assetIndex: 0 })),
            },
            fireflyPositionAttribute(perps),
        ]);
        // the envelope attribute re-parses into the exact spec layout
        expect(JSON.parse(payload.lpt1Attributes![0].value)).toEqual(ltp1PerpsEnvelope({ coin: 'BTC', assetIndex: 0 }));
    });

    test('perps payload without a position carries the context attribute only', async () => {
        const payload = buildLtp1PerpsCommentPayload({
            coin: 'BTC',
            assetIndex: 0,
            position: null,
            entityTag: await ltp1PerpsEntityTag(0),
        });
        expect(payload.lpt1Attributes).toHaveLength(1);
        expect(payload.lpt1Attributes![0].key).toBe(LTP1_CONTEXT_ATTRIBUTE_KEY);
    });

    test('token payload with a pre-computed digest stays sync-shaped and complete', async () => {
        const digestTag = await ltp1AssetDigestTag(pepeAsset.assetId);
        const payload = await buildLtp1TokenCommentPayload({ asset: pepeAsset, position: token, digestTag });
        expect(payload.lpt1Tags).toEqual(buildLtp1TokenTags(pepeAsset, digestTag));
        expect(payload.lpt1Attributes).toHaveLength(2);
        expect(payload.lpt1Attributes![0].key).toBe(LTP1_CONTEXT_ATTRIBUTE_KEY);
        expect(payload.lpt1Attributes![1]).toEqual(fireflyPositionAttribute(token));
    });

    test('token payload computes the same digest when it is not supplied', async () => {
        const digestTag = await ltp1AssetDigestTag(pepeAsset.assetId);
        expect(await buildLtp1TokenCommentPayload({ asset: pepeAsset })).toEqual(
            await buildLtp1TokenCommentPayload({ asset: pepeAsset, digestTag }),
        );
    });

    test('every produced tag stays within the ≤20 count / ≤50-byte limits', async () => {
        const tokenPayload = await buildLtp1TokenCommentPayload({ asset: pepeAsset });
        for (const tags of [
            buildLtp1PerpsCommentPayload({ coin: 'HYPE', assetIndex: 3, entityTag: await ltp1PerpsEntityTag(3) })
                .lpt1Tags,
            tokenPayload.lpt1Tags,
        ]) {
            expect(new Set(tags).size).toBe(tags.length);
            expect(tags.length).toBeLessThanOrEqual(20);
            for (const tag of tags) expect(utf8Bytes(tag)).toBeLessThanOrEqual(LTP1_MAX_TAG_BYTES);
            expect(tags).toContain(LTP1_ROOT_TAG);
        }
    });
});

describe('token position dust rule', () => {
    test('values ≥ $0.01 are visible; below or non-finite are not', () => {
        expect(isTokenPositionVisible(0.01)).toBe(true);
        expect(isTokenPositionVisible(50000)).toBe(true);
        expect(isTokenPositionVisible(0.009)).toBe(false);
        expect(isTokenPositionVisible(0)).toBe(false);
        expect(isTokenPositionVisible(Number.NaN)).toBe(false);
    });
});
