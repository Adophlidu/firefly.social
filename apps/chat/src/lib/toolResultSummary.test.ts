import { describe, expect, it } from 'vitest';

import { summarizeToolResult } from '#/lib/toolResultSummary.js';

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
        expect(summarizeToolResult('search_identity', { query: 'sujiyan' }, undefined)).toBe('sujiyan');
        expect(summarizeToolResult('search_identity', { query: 'sujiyan' }, { list: [1, 2] })).toBe('2 identities');
    });

    it('uses the preview host for sandbox_preview', () => {
        expect(summarizeToolResult('sandbox_preview', {}, { url: 'https://sb-1uw01wtihd93.vercel.run/page' })).toBe(
            'sb-1uw01wtihd93.vercel.run',
        );
    });

    it('uses the Etherscan operation name as the method', () => {
        expect(
            summarizeToolResult(
                'etherscan_request',
                { operation: 'account_txlist', chainid: '1', params: { address: '0xabc', offset: '10' } },
                {},
            ),
        ).toBe('account_txlist');
        expect(
            summarizeToolResult('etherscan_request', { module: 'account', action: 'txlist', address: '0xabc' }, {}),
        ).toBe('account.txlist');
        expect(summarizeToolResult('etherscan_request', { action: 'getabi', address: '0xabc' }, {})).toBe('getabi');
    });

    it('uses the OKX operation name as the method', () => {
        expect(
            summarizeToolResult('okx_request', { operation: 'dex_market_price', query: { chainIndex: '1' } }, {}),
        ).toBe('dex_market_price');
    });

    it('does not stringify unknown objects as JSON', () => {
        expect(summarizeToolResult('etherscan_request', { address: '0xabc' }, { status: '1', result: [] })).toBe(
            '0xabc',
        );
        expect(summarizeToolResult('mystery_tool', { foo: 1 }, { bar: 2 })).toBeNull();
    });

    it('summarizes platform-prefixed social tools from a handle', () => {
        expect(summarizeToolResult('farcaster_get_profile', { handle: 'dwr.eth' }, undefined)).toBe('dwr.eth');
    });
});
