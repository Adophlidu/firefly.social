import { describe, expect, it } from 'vitest';

import { defillamaHref, etherscanExplorerHref, summarizeToolResult } from '#/toolResultSummary.js';

describe('summarizeToolResult', () => {
    it('uses the bash command as the one-liner', () => {
        expect(summarizeToolResult('bash', { command: 'ls -la' }, { stdout: 'a\nb', exitCode: 0 })).toBe('ls -la');
    });

    it('uses the skill name, not the markdown body', () => {
        expect(summarizeToolResult('load_skill', { name: 'farcaster-and-lens' }, '# Skill\n\nDo this.')).toBe(
            'farcaster-and-lens',
        );
    });

    it('uses the file name for read_file and write_file', () => {
        expect(
            summarizeToolResult('read_file', { filePath: '/workspace/src/foo.ts' }, { path: '/workspace/src/foo.ts' }),
        ).toBe('foo.ts');
        expect(
            summarizeToolResult(
                'write_file',
                { filePath: '/workspace/src/foo.ts', content: '' },
                { path: '/workspace/src/foo.ts', existed: false },
            ),
        ).toBe('Created foo.ts');
        expect(
            summarizeToolResult(
                'write_file',
                { filePath: '/workspace/src/foo.ts', content: '' },
                { path: '/workspace/src/foo.ts', existed: true },
            ),
        ).toBe('Updated foo.ts');
    });

    it('combines grep pattern with matchCount', () => {
        expect(summarizeToolResult('grep', { pattern: 'summarizeToolResult' }, { matchCount: 1 })).toBe(
            '1 match for summarizeToolResult',
        );
        expect(summarizeToolResult('grep', { pattern: 'foo' }, { matchCount: 3 })).toBe('3 matches for foo');
    });

    it('combines glob pattern with file count', () => {
        expect(summarizeToolResult('glob', { pattern: '*.ts' }, { count: 2 })).toBe('2 files for *.ts');
        expect(summarizeToolResult('glob', { pattern: '*.ts' }, {})).toBe('*.ts');
    });

    it('uses the hostname for web_fetch', () => {
        expect(
            summarizeToolResult('web_fetch', { url: 'https://example.com/path' }, { url: 'https://example.com/path' }),
        ).toBe('example.com');
    });

    it('uses the search query for web_search', () => {
        expect(summarizeToolResult('web_search', { query: 'firefly wallet' }, undefined)).toBe('firefly wallet');
    });

    it('uses todo counts', () => {
        expect(
            summarizeToolResult(
                'todo',
                { todos: [] },
                { counts: { cancelled: 0, completed: 2, in_progress: 1, pending: 2, total: 5 }, todos: [] },
            ),
        ).toBe('2 of 5 done');
    });

    it('counts search_identity list items once output arrives', () => {
        expect(summarizeToolResult('search_identity', { keyword: 'sujiyan' }, undefined)).toBe('sujiyan');
        expect(summarizeToolResult('search_identity', { query: 'sujiyan' }, { list: [1, 2] })).toBe('2 identities');
    });

    it('lists the first search_identity names and summarizes the rest', () => {
        expect(
            summarizeToolResult(
                'search_identity',
                { keyword: 'suji' },
                {
                    list: [
                        { twitter: [{ handle: 'sujiyan', hit: true }] },
                        { farcaster: [{ handle: 'dwr', name: 'Dan', hit: true }] },
                        { ens: [{ name: 'vitalik.eth', hit: true }] },
                    ],
                },
            ),
        ).toBe('sujiyan, Dan, vitalik.eth');
        expect(
            summarizeToolResult(
                'search_identity',
                { keyword: 'suji' },
                {
                    list: [
                        { twitter: [{ handle: 'alice', hit: true }] },
                        { twitter: [{ handle: 'bob', hit: true }] },
                        { twitter: [{ handle: 'carol', hit: true }] },
                        { twitter: [{ handle: 'dave', hit: true }] },
                        { twitter: [{ handle: 'erin', hit: true }] },
                    ],
                },
            ),
        ).toBe('alice, bob, carol among 5 identities');
    });

    it('lists up to two firefly_wallet_list addresses and summarizes the rest', () => {
        expect(
            summarizeToolResult(
                'firefly_wallet_list',
                {},
                {
                    count: 1,
                    wallets: [{ address: '0x1234567890abcdef1234567890abcdef12345678', chainType: 'ethereum' }],
                },
            ),
        ).toBe('0x1234…5678');
        expect(
            summarizeToolResult(
                'firefly_wallet_list',
                {},
                {
                    count: 2,
                    wallets: [
                        { address: '0x1234567890abcdef1234567890abcdef12345678', chainType: 'ethereum' },
                        { address: '7xKXtdkJwS5rxNrL34cRSuNg1DVupFjheW4Sft9uK7R', chainType: 'solana' },
                    ],
                },
            ),
        ).toBe('0x1234…5678, 7xKXtd…uK7R');
        expect(
            summarizeToolResult(
                'firefly_wallet_list',
                {},
                {
                    count: 4,
                    wallets: [
                        { address: '0x1234567890abcdef1234567890abcdef12345678', chainType: 'ethereum' },
                        { address: '7xKXtdkJwS5rxNrL34cRSuNg1DVupFjheW4Sft9uK7R', chainType: 'solana' },
                        { address: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd', chainType: 'ethereum' },
                        { address: '9xKXtdkJwS5rxNrL34cRSuNg1DVupFjheW4Sft9uK7R', chainType: 'solana' },
                    ],
                },
            ),
        ).toBe('0x1234…5678, 7xKXtd…uK7R among 4 wallets');
    });

    it('uses the preview host and path for sandbox_preview', () => {
        expect(summarizeToolResult('sandbox_preview', {}, { url: 'https://sb-1uw01wtihd93.vercel.run/page' })).toBe(
            'sb-1uw01wtihd93.vercel.run/page',
        );
        expect(summarizeToolResult('sandbox_preview', {}, { url: 'https://sb-1uw01wtihd93.vercel.run/' })).toBe(
            'sb-1uw01wtihd93.vercel.run',
        );
    });

    it('falls back to the sandbox_preview input url', () => {
        expect(summarizeToolResult('sandbox_preview', { url: 'https://sb-1uw01wtihd93.vercel.run' }, undefined)).toBe(
            'sb-1uw01wtihd93.vercel.run',
        );
    });

    it('describes a sandbox port when there is no preview url', () => {
        expect(
            summarizeToolResult('sandbox_preview', { port: 3000 }, { ok: true, available: true, ports: [3000] }),
        ).toBe('Port 3000');
        expect(summarizeToolResult('sandbox_preview', { port: 3000, path: '/app' }, undefined)).toBe(
            'Port 3000 · /app',
        );
        expect(summarizeToolResult('sandbox_preview', {}, { ports: [3000, 5173] })).toBe('Ports 3000, 5173');
    });

    it('uses a live-site fallback once sandbox_preview returns without a target', () => {
        expect(summarizeToolResult('sandbox_preview', {}, { ok: true })).toBe('Live site');
        expect(summarizeToolResult('sandbox_preview', undefined, undefined)).toBeNull();
    });

    it('uses an explorer page URL for etherscan_request', () => {
        expect(
            summarizeToolResult(
                'etherscan_request',
                { operation: 'account_txlist', chainid: '1', params: { address: '0xabc', offset: '10' } },
                {},
            ),
        ).toBe('etherscan.io/address/0xabc');
        expect(
            etherscanExplorerHref({
                operation: 'account_txlist',
                chainid: '1',
                params: { address: '0xabc', offset: '10' },
            }),
        ).toBe('https://etherscan.io/address/0xabc');
        expect(
            summarizeToolResult(
                'etherscan_request',
                {
                    operation: 'account_token_tx',
                    chainid: '137',
                    params: { address: '0x1234567890abcdef1234567890abcdef12345678', sort: 'desc' },
                },
                {},
            ),
        ).toBe('polygonscan.com/address/0x1234…5678#tokentx');
        expect(
            summarizeToolResult('etherscan_request', { module: 'account', action: 'txlist', address: '0xabc' }, {}),
        ).toBe('etherscan.io/address/0xabc');
        expect(summarizeToolResult('etherscan_request', { action: 'getabi', address: '0xabc' }, {})).toBe(
            'etherscan.io/address/0xabc#code',
        );
    });

    it('uses the OKX operation name as the method', () => {
        expect(
            summarizeToolResult('okx_request', { operation: 'dex_market_price', query: { chainIndex: '1' } }, {}),
        ).toBe('dex_market_price');
    });

    it('summarizes defillama_request with the public page or operation · detail', () => {
        expect(
            summarizeToolResult('defillama_request', { operation: 'protocol', params: { protocol: 'Aave' } }, {}),
        ).toBe('defillama.com/protocol/aave');
        expect(defillamaHref({ operation: 'protocol', params: { protocol: 'Aave' } })).toBe(
            'https://defillama.com/protocol/aave',
        );
        expect(
            summarizeToolResult(
                'defillama_request',
                { operation: 'yield_pools', params: { chain: 'Base', limit: '10' } },
                {},
            ),
        ).toBe('yield_pools · Base');
        expect(
            summarizeToolResult(
                'defillama_request',
                { operation: 'token_prices', params: { coins: 'coingecko:ethereum, ethereum:0xdead' } },
                {},
            ),
        ).toBe('token_prices · coingecko:ethereum +1');
        expect(summarizeToolResult('defillama_request', { operation: 'chains' }, {})).toBe('chains');
        expect(
            summarizeToolResult('defillama_request', { operation: 'chain_tvl_history', params: { chain: 'Base' } }, {}),
        ).toBe('defillama.com/chain/Base');
        expect(defillamaHref({ operation: 'yield_pools', params: { chain: 'Base' } })).toBeNull();
    });

    it('does not stringify unknown objects as JSON', () => {
        expect(summarizeToolResult('etherscan_request', { address: '0xabc' }, { status: '1', result: [] })).toBe(
            'etherscan.io/address/0xabc',
        );
        expect(summarizeToolResult('mystery_tool', { foo: 1 }, { bar: 2 })).toBeNull();
    });

    it('summarizes platform-prefixed social tools from a handle', () => {
        expect(summarizeToolResult('farcaster_get_profile', { handle: 'dwr.eth' }, undefined)).toBe('dwr.eth');
    });

    it('names the market_data operation and what it read', () => {
        expect(
            summarizeToolResult(
                'market_data',
                { operation: 'chart', params: { chart: 'funding_rate', limit: 30 } },
                {},
            ),
        ).toBe('chart · funding_rate');
        expect(
            summarizeToolResult('market_data', { operation: 'etf_fund_flows', params: { ticker: 'IBIT' } }, {}),
        ).toBe('etf_fund_flows · IBIT');
        expect(summarizeToolResult('market_data', { operation: 'fomc_probabilities' }, {})).toBe('fomc_probabilities');
    });

    it('describes Farcaster cast search hits instead of a bare count', () => {
        expect(
            summarizeToolResult('farcaster_get_cast_search', { keyword: 'firefly' }, { casts: Array(20).fill({}) }),
        ).toBe('20 casts for firefly');
        expect(summarizeToolResult('farcaster_get_cast_search', { fid: '966' }, { list: Array(20).fill({}) })).toBe(
            '20 casts for 966',
        );
        expect(summarizeToolResult('farcaster_get_cast_search', {}, { casts: Array(20).fill({}) })).toBe('20 casts');
    });
});
