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

    it('uses the command-line icon for bash', () => {
        const model = toolRowModel('bash', undefined, undefined, undefined);
        expect(model.title).toBe('Bash');
        expect(model.icon).toBe('cli');
    });

    it('uses the sandbox icon for sandbox_preview', () => {
        const model = toolRowModel('sandbox_preview', undefined, undefined, undefined);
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

    it('compacts input args for the in-flight detail', () => {
        const model = toolRowModel('load_skill', { name: 'farcaster-and-lens' }, undefined, undefined);
        expect(model.input).toBe('{"name":"farcaster-and-lens"}');
        expect(toolRowDetail(model)).toBe('{"name":"farcaster-and-lens"}');
    });

    it('prefers the return value over input once output is available', () => {
        const model = toolRowModel('search_identity', { query: 'sujiyan' }, { list: [1, 2] }, undefined);
        expect(model.input).toBe('{"query":"sujiyan"}');
        expect(model.output).toBe('{"list":[1,2]}');
        expect(toolRowDetail(model)).toBe('{"list":[1,2]}');
    });

    it('prefers the error message over input and output', () => {
        const model = toolRowModel('web_fetch', { url: 'https://example.com' }, undefined, 'Timed out\nretry later');
        expect(toolRowDetail(model)).toBe('Timed out');
    });

    it('keeps showing input when the return value is empty', () => {
        const model = toolRowModel('glob', { pattern: '*.ts' }, {}, undefined);
        expect(toolRowDetail(model)).toBe('{"pattern":"*.ts"}');
    });

    it('returns null detail when nothing has arrived yet', () => {
        const model = toolRowModel('web_search', undefined, undefined, undefined);
        expect(toolRowDetail(model)).toBeNull();
    });
});
