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
    resolveLtp1NativeCoinGeckoId,
    resolveLtp1TokenAsset,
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
