import { describe, expect, it } from 'vitest';

import { toolRowDetail, toolRowModel } from '#/lib/toolRowModel.js';

describe('toolRowModel', () => {
    it('uses the humanized tool name, not the variant category', () => {
        const model = toolRowModel('search_identity', { query: 'sujiyan' }, undefined, undefined);
        expect(model.title).toBe('Search Identity');
        expect(model.variant).toBe('social');
        expect(model.icon).toBe('identity');
    });

    it('uses the etherscan icon for etherscan_request', () => {
        const model = toolRowModel('etherscan_request', undefined, undefined, undefined);
        expect(model.title).toBe('Etherscan Request');
        expect(model.icon).toBe('etherscan');
    });

    it('links etherscan_request to the public explorer page', () => {
        const model = toolRowModel(
            'etherscan_request',
            { operation: 'account_txlist', chainid: '1', params: { address: '0xabc' } },
            {},
            undefined,
        );
        expect(model.summary).toBe('etherscan.io/address/0xabc');
        expect(model.summaryHref).toBe('https://etherscan.io/address/0xabc');
    });

    it('uses the command-line icon for bash', () => {
        const model = toolRowModel('bash', undefined, undefined, undefined);
        expect(model.title).toBe('Bash');
        expect(model.icon).toBe('cli');
    });

    it('uses the sandbox icon for sandbox_preview', () => {
        const model = toolRowModel('sandbox_preview', undefined, undefined, undefined);
        expect(model.title).toBe('Preview Site');
        expect(model.icon).toBe('sandbox');
        expect(model.variant).toBe('read');
    });

    it('uses the document icon for read_file', () => {
        const model = toolRowModel('read_file', undefined, undefined, undefined);
        expect(model.icon).toBe('readFile');
    });

    it('uses the pencil icon for write_file', () => {
        const model = toolRowModel('write_file', undefined, undefined, undefined);
        expect(model.icon).toBe('writeFile');
        expect(model.title).toBe('Write File');
    });

    it('titles write_file as Update File when the path already existed', () => {
        const model = toolRowModel(
            'write_file',
            { filePath: '/workspace/foo.ts' },
            { path: '/workspace/foo.ts', existed: true },
            undefined,
        );
        expect(model.title).toBe('Update File');
    });

    it('keeps Write File when creating a new path', () => {
        const model = toolRowModel(
            'write_file',
            { filePath: '/workspace/foo.ts' },
            { path: '/workspace/foo.ts', existed: false },
            undefined,
        );
        expect(model.title).toBe('Write File');
    });

    it('uses the clipboard-list icon for todo', () => {
        const model = toolRowModel('todo', undefined, undefined, undefined);
        expect(model.icon).toBe('todo');
    });

    it('uses the OKX icon and title for okx_request', () => {
        const model = toolRowModel('okx_request', undefined, undefined, undefined);
        expect(model.title).toBe('OKX Request');
        expect(model.icon).toBe('okx');
    });

    it('uses the Farcaster icon for farcaster_ prefixed tools', () => {
        const model = toolRowModel('farcaster_get_profile', undefined, undefined, undefined);
        expect(model.icon).toBe('farcaster');
        expect(model.variant).toBe('social');
    });

    it('uses the Lens icon for lens_ prefixed tools', () => {
        const model = toolRowModel('lens_get_profile', undefined, undefined, undefined);
        expect(model.icon).toBe('lens');
        expect(model.variant).toBe('social');
    });

    it('uses the OKX icon for any okx_ prefix', () => {
        const model = toolRowModel('okx_swap', undefined, undefined, undefined);
        expect(model.icon).toBe('okx');
        expect(model.variant).toBe('trade');
    });

    it.each([
        ['crypto_quotes_latest', 'quotes'],
        ['get_crypto_metadata', 'metadata'],
        ['exchange_info', 'exchange'],
        ['fear_and_greed_latest', 'sentiment'],
        ['search_markets', 'markets'],
        ['erc20_allowance', 'allowance'],
        ['evm_transaction_rescue', 'rescue'],
        ['uniswap_v3_liquidity', 'liquidity'],
        ['firefly_get_account_connection', 'connection'],
        ['firefly_wallet_list', 'walletList'],
        ['firefly_wallet_balance', 'wallet'],
        ['firefly_wallet_transactions', 'walletTx'],
        ['firefly_wallet_sign_message', 'signMessage'],
        ['firefly_wallet_sign_typed_data', 'signTypedData'],
        ['firefly_wallet_sign_transaction', 'signTx'],
        ['firefly_wallet_send_transaction', 'sendTx'],
        ['grep', 'grep'],
        ['glob', 'glob'],
        ['image_context', 'image'],
        ['load_skill', 'skill'],
        ['web_search', 'search'],
        ['web_fetch', 'read'],
    ] as const)('%s → %s', (toolName, icon) => {
        expect(toolRowModel(toolName, undefined, undefined, undefined).icon).toBe(icon);
    });

    it('strips the firefly_ prefix from the title', () => {
        const model = toolRowModel('firefly_wallet_list', undefined, undefined, undefined);
        expect(model.title).toBe('Wallet List');
    });

    it('uses a translated title for load_skill', () => {
        expect(toolRowModel('load_skill', undefined, undefined, undefined).title).toBe('Load Skill');
    });

    it('keeps the platform brand and translates the action', () => {
        expect(toolRowModel('farcaster_get_profile', undefined, undefined, undefined).title).toBe(
            'Farcaster Get Profile',
        );
        expect(toolRowModel('okx_swap', undefined, undefined, undefined).title).toBe('OKX Swap');
    });

    it('summarizes in-flight args as a phrase, not JSON', () => {
        const model = toolRowModel('load_skill', { name: 'farcaster-and-lens' }, undefined, undefined);
        expect(model.summary).toBe('farcaster-and-lens');
        expect(toolRowDetail(model)).toBe('farcaster-and-lens');
    });

    it('prefers a result sentence once output is available', () => {
        const model = toolRowModel('search_identity', { query: 'sujiyan' }, { list: [1, 2] }, undefined);
        expect(model.summary).toBe('2 identities');
        expect(toolRowDetail(model)).toBe('2 identities');
    });

    it('prefers the error message over the summary', () => {
        const model = toolRowModel('web_fetch', { url: 'https://example.com' }, undefined, 'Timed out\nretry later');
        expect(toolRowDetail(model)).toBe('Timed out');
    });

    it('keeps showing a useful phrase when the return value is empty', () => {
        const model = toolRowModel('glob', { pattern: '*.ts' }, {}, undefined);
        expect(toolRowDetail(model)).toBe('*.ts');
    });

    it('returns null detail when nothing has arrived yet', () => {
        const model = toolRowModel('web_search', undefined, undefined, undefined);
        expect(toolRowDetail(model)).toBeNull();
    });
});
