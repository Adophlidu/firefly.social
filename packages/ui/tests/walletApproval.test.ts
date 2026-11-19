import type { ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import {
    applyWalletToken,
    describeWalletApproval,
    describeWalletApprovalFromPart,
    resolveApprovalAction,
} from '#/walletApproval.js';

function messageAction(input: Record<string, unknown>) {
    return { toolName: 'firefly_wallet_sign_message', input };
}

function typedDataAction(typedData: Record<string, unknown>) {
    return { toolName: 'firefly_wallet_sign_typed_data', input: { typed_data: typedData } };
}

function txAction(toolName: string, input: Record<string, unknown>) {
    return { toolName, input };
}

function approvalPart(toolName: string, input: unknown, action?: { toolName: string; input: unknown }): ChatToolPart {
    return {
        type: 'dynamic-tool',
        toolCallId: 'call-1',
        toolName,
        input,
        state: 'approval-requested',
        approval: { id: 'appr-1' },
        toolMetadata: {
            eve: {
                kind: 'tool-call',
                name: toolName,
                inputRequest: {
                    kind: 'tool-approval',
                    prompt: `Approve tool call: ${toolName}`,
                    requestId: 'req-1',
                    options: [
                        { id: 'approve', label: 'Approve' },
                        { id: 'deny', label: 'Deny', style: 'danger' },
                    ],
                    ...(action ? { action } : {}),
                },
            },
        },
    } as ChatToolPart;
}

const MAIL = {
    domain: { name: 'Ether Mail', chainId: 1, verifyingContract: '0xCcCc' },
    types: { Mail: [{ name: 'contents', type: 'string' }] },
    primaryType: 'Mail',
    message: { contents: 'Hello, Bob!' },
};

const SEPOLIA_SEND = {
    chain_id: 11155111,
    from: '0xf17879A84780701532502c0053afB5513623F162',
    to: '0x1111111111111111111111111111111111111111',
    value: '0xb1a2bc2ec50000',
    nonce: 3,
    gas_limit: '0x5208',
    max_fee_per_gas: '0x59682f00',
};

describe('resolveApprovalAction', () => {
    it('prefers inputRequest.action when the projection kept it', () => {
        const part = approvalPart(
            'firefly_wallet_sign_message',
            { chain: 'evm', message: 'from-part' },
            { toolName: 'firefly_wallet_sign_message', input: { chain: 'evm', message: 'from-action' } },
        );
        expect(resolveApprovalAction(part)).toEqual({
            toolName: 'firefly_wallet_sign_message',
            input: { chain: 'evm', message: 'from-action' },
        });
    });

    it('falls back to the tool part when eve stripped action', () => {
        const part = approvalPart('firefly_wallet_sign_message', { chain: 'evm', message: 'from-part' });
        expect(resolveApprovalAction(part)).toEqual({
            toolName: 'firefly_wallet_sign_message',
            input: { chain: 'evm', message: 'from-part' },
        });
    });
});

describe('describeWalletApproval', () => {
    it('leaves anything that is not a wallet signature to the channel', () => {
        expect(describeWalletApproval({ toolName: 'firefly_wallet_list', input: {} })).toBeNull();
        expect(describeWalletApproval(undefined)).toBeNull();
        expect(describeWalletApproval({})).toBeNull();
    });

    it('shows the message instead of the tool name', () => {
        const view = describeWalletApproval(messageAction({ chain: 'evm', message: 'Sign in to example.com' }));

        expect(view?.headline).toContain('Firefly EVM wallet');
        expect(view?.summary).toBe('Sign in to example.com');
        expect(view?.payload).toBe('Sign in to example.com');
        expect(view?.rows).toEqual([{ label: 'Wallet', value: 'EVM' }]);
        expect(view?.warnings).toEqual([]);
    });

    it('decodes hex so the user reads text rather than bytes', () => {
        const view = describeWalletApproval(messageAction({ chain: 'evm', message: '0x68656c6c6f' }));
        expect(view?.payload).toBe('hello');
    });

    it('names the Solana wallet when that is the one signing', () => {
        const view = describeWalletApproval(messageAction({ chain: 'solana', message: 'hi' }));
        expect(view?.headline).toContain('Firefly Solana wallet');
        expect(view?.rows).toEqual([{ label: 'Wallet', value: 'Solana' }]);
    });

    it('warns when the message is an unreadable hash', () => {
        const view = describeWalletApproval(messageAction({ chain: 'evm', message: `0x${'a'.repeat(64)}` }));
        expect(view?.warnings[0]).toContain('32-byte hash');
        expect(view?.payload).toBe(`0x${'a'.repeat(64)}`);
    });

    it('lays out the domain a typed signature belongs to', () => {
        const view = describeWalletApproval(typedDataAction(MAIL));

        expect(view?.rows).toEqual([
            { label: 'Type', value: 'Mail' },
            { label: 'Domain', value: 'Ether Mail' },
            { label: 'Chain ID', value: '1' },
            { label: 'Contract', value: '0xCcCc' },
        ]);
        expect(view?.payload).toBe('{\n    "contents": "Hello, Bob!"\n}');
        expect(view?.summary).toBe('Mail · Ether Mail');
        expect(view?.warnings).toEqual([]);
    });

    it('leads with the warning for a permit, and still shows what it authorizes', () => {
        const view = describeWalletApproval(
            typedDataAction({ ...MAIL, primaryType: 'Permit', message: { spender: '0xdead', value: '1000000' } }),
        );

        expect(view?.warnings[0]).toContain('spending authorization');
        expect(view?.payload).toContain('0xdead');
        expect(view?.payload).toContain('1000000');
    });

    it('survives a payload missing everything it wants to show', () => {
        const view = describeWalletApproval(typedDataAction({}));
        expect(view?.rows[0]).toEqual({ label: 'Type', value: 'unknown' });
        expect(view?.headline).toContain('structured data');
    });
});

describe('describeWalletApproval — transactions', () => {
    it('says what a send does, on which chain, and what gas can cost', () => {
        const view = describeWalletApproval(txAction('firefly_wallet_send_transaction', SEPOLIA_SEND));

        expect(view?.headline).toContain('Send this transaction from your Firefly wallet on Sepolia?');
        expect(view?.kind).toBe('native-send');
        expect(view?.summary).toBe('Send 0.05 ETH to 0x1111…1111');
        expect(view?.rows).toEqual(
            expect.arrayContaining([
                { label: 'Value', value: '0.05 ETH' },
                { label: 'Chain', value: 'Sepolia (testnet — no real value)' },
                { label: 'From', value: '0xf178…F162' },
                { label: 'To', value: '0x1111…1111' },
                { label: 'Nonce', value: '3' },
                { label: 'Gas at most', value: '0.0000315 ETH' },
            ]),
        );
        expect(view?.rows.some((row) => row.label === 'Action')).toBe(false);
    });

    it('does not let a signature read as harmless just because nothing is broadcast', () => {
        const view = describeWalletApproval(txAction('firefly_wallet_sign_transaction', SEPOLIA_SEND));
        expect(view?.headline).toContain('not broadcast now');
        expect(view?.headline).toContain('can broadcast it later');
    });

    it('shows raw units, never a default-18 amount, when the token is unknown', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                value: '0x0',
                data: '0xa9059cbb000000000000000000000000111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000b1a2bc2ec50000',
            }),
        );

        expect(view?.kind).toBe('erc20-transfer');
        expect(view?.summary).toBe('Transfer 50000000000000000 raw units of the token at 0x1111…1111 to 0x1111…1111');
        expect(view?.needsToken).toBe(true);
        expect(view?.rows.find((row) => row.label === 'Amount')?.value).toBe('50000000000000000 raw units');
        expect(view?.warnings.some((warning) => warning.includes('raw units'))).toBe(true);
        expect(view?.rows.find((row) => row.label === 'Recipient')?.value).toBe(
            '0x1111111111111111111111111111111111111111',
        );
    });

    it('uses well-known token decimals and symbol for USDC', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 1,
                to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
                value: '0x0',
                data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${'0'.repeat(58)}0f4240`,
            }),
        );

        expect(view?.kind).toBe('erc20-transfer');
        expect(view?.summary).toBe('Transfer 1 USDC to 0x1111…1111');
        expect(view?.token?.name).toBe('USD Coin');
        expect(view?.token?.logoUrl).toBe(
            'https://stamp.firefly.land/logo/1/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        );
        expect(view?.needsToken).toBe(false);
        expect(view?.rows.find((row) => row.label === 'Amount')?.value).toBe('1 USDC');
        expect(view?.rows.find((row) => row.label === 'Token')?.value).toBe('0xA0b8…eB48');
    });

    it('ignores token metadata the model put in the tool input', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                value: '0x0',
                symbol: 'MOCK',
                decimals: 8,
                logo_url: 'https://evil.example/logo.png',
                token: { symbol: 'USDC', decimals: 18 },
                data: '0xa9059cbb00000000000000000000000011111111111111111111111111111111111111110000000000000000000000000000000000000000000000000000000005f5e100',
            }),
        );

        expect(view?.summary).toBe('Transfer 100000000 raw units of the token at 0x1111…1111 to 0x1111…1111');
        expect(view?.token?.named).toBe(false);
        expect(view?.token?.logoUrl).not.toContain('evil.example');
        expect(view?.needsToken).toBe(true);
    });

    it('formats 5,000 USDC on Base with Base USDC decimals', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 8453,
                to: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
                value: '0x0',
                data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${(5_000_000_000).toString(16).padStart(64, '0')}`,
            }),
        );

        expect(view?.summary).toBe('Transfer 5000 USDC to 0x1111…1111');
        expect(view?.needsToken).toBe(false);
    });

    it('does not apply a well-known address from another chain', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 8453,
                to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
                value: '0x0',
                data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${'0'.repeat(58)}0f4240`,
            }),
        );

        expect(view?.amount).toEqual({ formatted: '1000000', symbol: 'raw units' });
        expect(view?.needsToken).toBe(true);
    });

    it('uses 18 decimals for USDT on BNB Chain', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 56,
                to: '0x55d398326f99059fF775485246999027B3197955',
                value: '0x0',
                data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${(10n ** 18n).toString(16).padStart(64, '0')}`,
            }),
        );

        expect(view?.summary).toBe('Transfer 1 USDT to 0x1111…1111');
    });

    it('leads with the warning when the transaction is an unlimited approval', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 1,
                to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
                value: '0x0',
                data: `0x095ea7b3${'0'.repeat(24)}${'22'.repeat(20)}${'f'.repeat(64)}`,
            }),
        );

        expect(view?.kind).toBe('erc20-approve');
        expect(view?.warnings[0]).toContain('unlimited approval');
        expect(view?.summary).toContain('UNLIMITED');
        expect(view?.amount).toEqual({ formatted: 'Unlimited', symbol: 'USDC', unlimited: true });
        expect(view?.spender).toBe('0x2222222222222222222222222222222222222222');
        expect(view?.token?.name).toBe('USD Coin');
        expect(view?.needsRisk).toBe(true);
        expect(view?.warnings.some((warning) => warning.includes('raw units'))).toBe(false);
        expect(view?.rows.find((row) => row.label === 'Spender')?.value).toBe(
            '0x2222222222222222222222222222222222222222',
        );
        expect(view?.rows.find((row) => row.label === 'Chain')?.value).toBe('Ethereum');
    });

    it('lists a bundled allowance ahead of the transaction that spends it', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 137,
                data: '0xb80c2f09',
                approvals: [
                    {
                        token: '0x3333333333333333333333333333333333333333',
                        spender: '0x3B86917369B83a6892f553609F3c2F439C184e31',
                        amount: '5000000',
                    },
                ],
            }),
        );

        expect(view?.headline).toContain('Approve the token allowance and send this transaction');
        expect(view?.rows[0]?.label).toBe('Approve first');
        expect(view?.rows[0]?.value).toContain('5000000 raw units');
        expect(view?.rows.find((row) => row.label === 'Allowance spender')?.value).toBe(
            '0x3B86917369B83a6892f553609F3c2F439C184e31',
        );
        expect(view?.rows.find((row) => row.label === 'Allowance token')?.value).toBe(
            '0x3333333333333333333333333333333333333333',
        );
        expect(view?.warnings[0]).toContain('also approves the token allowance');
        expect(view?.warnings.some((warning) => warning.includes('without another confirmation'))).toBe(true);
        expect(view?.summary).toContain(' → ');
        // The transaction itself is still classified as what it is.
        expect(view?.kind).toBe('contract-call');
    });

    it('warns about an unlimited bundled allowance and ignores allowances on a signature', () => {
        const input = {
            ...SEPOLIA_SEND,
            data: '0xb80c2f09',
            approvals: [
                {
                    token: '0x3333333333333333333333333333333333333333',
                    spender: '0x2222222222222222222222222222222222222222',
                    amount: (2n ** 256n - 1n).toString(),
                },
            ],
        };
        const sending = describeWalletApproval(txAction('firefly_wallet_send_transaction', input));
        expect(sending?.rows[0]?.value).toContain('UNLIMITED');
        expect(sending?.warnings.some((warning) => warning.includes('unlimited approval'))).toBe(true);

        const signing = describeWalletApproval(txAction('firefly_wallet_sign_transaction', input));
        expect(signing?.rows.some((row) => row.label === 'Approve first')).toBe(false);
    });

    it('leaves a send without allowances exactly as it was', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', { ...SEPOLIA_SEND, data: '0xdeadbeef', approvals: [] }),
        );
        expect(view?.headline).toContain('Send this transaction from your Firefly wallet');
        expect(view?.rows.some((row) => row.label === 'Approve first')).toBe(false);
    });

    it('shows the calldata it could not decode instead of pretending there is none', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', { ...SEPOLIA_SEND, data: '0xdeadbeef' }),
        );

        expect(view?.payload).toBe('0xdeadbeef');
        expect(view?.kind).toBe('contract-call');
        expect(view?.warnings[0]).toContain('cannot be read off the transaction');
    });

    it('treats missing to plus calldata as a contract deploy', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                chain_id: 1,
                from: '0xf17879A84780701532502c0053afB5513623F162',
                data: `0x6080604052${'aa'.repeat(120)}`,
                gas_limit: '0x30d40',
                max_fee_per_gas: '0x59682f00',
            }),
        );

        expect(view?.kind).toBe('deploy');
        expect(view?.summary).toBe('Deploy a new contract');
        expect(view?.bytecodeBytes).toBe(125);
        expect(view?.needsRisk).toBe(true);
        expect(view?.rows.find((row) => row.label === 'Bytecode')?.value).toBe('125 bytes');
        expect(view?.rows.some((row) => row.label === 'To')).toBe(false);
        expect(view?.payload).toBeUndefined();
    });

    it('treats a zero to-address plus calldata as a contract deploy', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                chain_id: 1,
                to: '0x0000000000000000000000000000000000000000',
                data: '0x60806040',
            }),
        );

        expect(view?.kind).toBe('deploy');
        expect(view?.rows.some((row) => row.label === 'To')).toBe(false);
    });

    it('shows a limited ERC-20 approve as token details and an amount', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                chain_id: 1,
                to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
                value: '0x0',
                data: `0x095ea7b3${'0'.repeat(24)}${'22'.repeat(20)}${'0'.repeat(58)}0f4240`,
            }),
        );

        expect(view?.kind).toBe('erc20-approve');
        expect(view?.amount).toEqual({ formatted: '1', symbol: 'USDC' });
        expect(view?.token?.name).toBe('USD Coin');
        expect(view?.needsToken).toBe(false);
        expect(view?.rows.find((row) => row.label === 'Spender')?.value).toBe(
            '0x2222222222222222222222222222222222222222',
        );
        expect(view?.rows.find((row) => row.label === 'Token')?.value).toBe('0xA0b8…eB48');
    });

    it('leaves out a field the request never carried rather than printing undefined', () => {
        const { nonce: _dropped, to: _alsoDropped, ...partial } = SEPOLIA_SEND;
        const view = describeWalletApproval(txAction('firefly_wallet_send_transaction', partial));

        expect(JSON.stringify(view)).not.toContain('undefined');
        expect(view?.rows.some((row) => row.label === 'Nonce')).toBe(false);
        expect(view?.rows.some((row) => row.label === 'To')).toBe(false);
    });
});

describe('applyWalletToken', () => {
    it('reformats an unknown approve once decimals and symbol arrive', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                to: '0x3333333333333333333333333333333333333333',
                value: '0x0',
                data: `0x095ea7b3${'0'.repeat(24)}${'22'.repeat(20)}${'0'.repeat(58)}0f4240`,
            }),
        );
        expect(view?.needsToken).toBe(true);
        expect(view?.amount).toEqual({ formatted: '1000000', symbol: 'raw units' });
        expect(view?.warnings.some((warning) => warning.includes('raw units'))).toBe(true);

        const enriched = applyWalletToken(view!, {
            address: '0x3333333333333333333333333333333333333333',
            symbol: 'USDC',
            name: 'USD Coin',
            decimals: 6,
            named: true,
        });

        expect(enriched.needsToken).toBe(false);
        expect(enriched.amount).toEqual({ formatted: '1', symbol: 'USDC' });
        expect(enriched.token?.name).toBe('USD Coin');
        expect(enriched.summary).toContain('1 USDC');
        expect(enriched.rows.find((row) => row.label === 'Token')?.value).toBe('0x3333…3333');
        expect(enriched.warnings.some((warning) => warning.includes('raw units'))).toBe(false);
    });
});

describe('describeWalletApprovalFromPart', () => {
    it('renders a sign-message payload from a projected tool part', () => {
        const view = describeWalletApprovalFromPart(
            approvalPart('firefly_wallet_sign_message', { chain: 'evm', message: 'Sign in to example.com' }),
        );
        expect(view?.payload).toBe('Sign in to example.com');
        expect(view?.headline).toContain('Firefly EVM wallet');
    });
});
