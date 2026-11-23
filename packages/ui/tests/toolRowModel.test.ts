import { describe, expect, it } from 'vitest';

import { isAgentInternalToolError, toolRowDetail, toolRowFailureReason, toolRowModel } from '#/toolRowModel.js';

describe('toolRowModel', () => {
    it('uses the humanized tool name, not the variant category', () => {
        const model = toolRowModel('search_identity', { query: 'sujiyan' }, undefined, undefined);
        expect(model.title).toBe('Search Identity');
        expect(model.variant).toBe('social');
    });

    it('titles etherscan_request as Etherscan Request', () => {
        const model = toolRowModel('etherscan_request', undefined, undefined, undefined);
        expect(model.title).toBe('Etherscan Request');
        expect(model.variant).toBe('chain');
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

    it.each([
        ['market_data', 'Market Data', 'market'],
        ['crypto_price_history', 'Price History', 'market'],
        ['okx_cex_market', 'OKX Market', 'market'],
        ['okx_cex_request', 'OKX Account', 'trade'],
        ['okx_cex_connect', 'Connect OKX', 'trade'],
        ['polymarket_trader', 'Polymarket Trader', 'market'],
        ['blockscout_transaction', 'Blockscout Transaction', 'chain'],
        ['firefly_wallet_send_solana_transaction', 'Send Solana Transaction', 'wallet'],
        ['save_artifact', 'Save File', 'others'],
    ] as const)('titles %s as %s in the %s variant', (name, title, variant) => {
        const model = toolRowModel(name, undefined, undefined, undefined);
        expect(model.title).toBe(title);
        expect(model.variant).toBe(variant);
    });

    it('titles bash as Bash', () => {
        const model = toolRowModel('bash', undefined, undefined, undefined);
        expect(model.title).toBe('Bash');
        expect(model.variant).toBe('others');
    });

    it('titles sandbox_preview as Preview Site', () => {
        const model = toolRowModel('sandbox_preview', undefined, undefined, undefined);
        expect(model.title).toBe('Preview Site');
        expect(model.variant).toBe('read');
    });

    it('titles write_file as Write File', () => {
        const model = toolRowModel('write_file', undefined, undefined, undefined);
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

    it('uses the OKX title for okx_request', () => {
        const model = toolRowModel('okx_request', undefined, undefined, undefined);
        expect(model.title).toBe('OKX Request');
        expect(model.variant).toBe('trade');
    });

    it('titles defillama_request as DefiLlama Request', () => {
        const model = toolRowModel(
            'defillama_request',
            { operation: 'protocol', params: { protocol: 'Aave' } },
            {},
            undefined,
        );
        expect(model.title).toBe('DefiLlama Request');
        expect(model.variant).toBe('market');
        expect(model.summary).toBe('defillama.com/protocol/aave');
        expect(model.summaryHref).toBe('https://defillama.com/protocol/aave');
    });

    it('classifies farcaster_ prefixed tools as social', () => {
        const model = toolRowModel('farcaster_get_profile', undefined, undefined, undefined);
        expect(model.variant).toBe('social');
    });

    it('classifies lens_ prefixed tools as social', () => {
        const model = toolRowModel('lens_get_profile', undefined, undefined, undefined);
        expect(model.variant).toBe('social');
    });

    it('classifies any okx_ prefix as trade', () => {
        const model = toolRowModel('okx_swap', undefined, undefined, undefined);
        expect(model.variant).toBe('trade');
    });

    it('strips the firefly_ prefix from the title', () => {
        const model = toolRowModel('firefly_wallet_list', undefined, undefined, undefined);
        expect(model.title).toBe('Wallet List');
    });

    it('uses a translated title for load_skill', () => {
        expect(toolRowModel('load_skill', undefined, undefined, undefined).title).toBe('Load Skill');
    });

    it('titles and summarizes a skill load under every name eve has used for it', () => {
        for (const name of ['eve__skill', 'eve:load-skill']) {
            const model = toolRowModel(name, { name: 'farcaster-and-lens' }, undefined, undefined);
            expect(model.title).toBe('Load Skill');
            expect(model.summary).toBe('farcaster-and-lens');
        }
    });

    it('titles the skill install and management tools and names the skill', () => {
        const install = toolRowModel(
            'skill_install',
            { source: 'npx skills add anthropics/skills --skill pdf' },
            { installed: true, skill: { id: 's1', name: 'pdf' } },
            undefined,
        );
        expect(install.title).toBe('Install Skill');
        expect(install.summary).toBe('pdf');

        const publish = toolRowModel('skills__publish', { name: 'weekly-report' }, undefined, undefined);
        expect(publish.title).toBe('Publish Skill');
        expect(publish.summary).toBe('weekly-report');
    });

    it('uses a translated title for ask_question', () => {
        expect(toolRowModel('ask_question', undefined, undefined, undefined).title).toBe('Ask Question');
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
        expect(model.errorSummary).toBe('Timed out');
        expect(model.summary).toBe('example.com');
        expect(toolRowDetail(model)).toBe('Timed out');
    });

    it('omits a failure reason that only repeats Failed or Denied', () => {
        expect(toolRowFailureReason('Timed out', 'Failed')).toBe('Timed out');
        expect(toolRowFailureReason('Failed', 'Failed')).toBeNull();
        expect(toolRowFailureReason('Denied', 'Denied')).toBeNull();
        expect(toolRowFailureReason(null, 'Failed')).toBeNull();
    });

    it('treats redirect / call-again copy as model-only, not a user-facing failure', () => {
        const redirect = 'Request redirected to https://app.ens.domains/suji.eth. Call web_fetch again with that URL.';
        expect(isAgentInternalToolError(redirect)).toBe(true);
        expect(isAgentInternalToolError('Timed out')).toBe(false);
        expect(toolRowFailureReason(redirect, 'Failed')).toBeNull();

        const model = toolRowModel('web_fetch', { url: 'https://ens.domains/suji.eth' }, undefined, undefined);
        expect(model.summary).toBe('ens.domains');
        expect(toolRowDetail(model)).toBe('ens.domains');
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
