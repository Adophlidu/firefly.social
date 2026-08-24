import type { ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import { describeWalletApproval, describeWalletApprovalFromPart, resolveApprovalAction } from '#/walletApproval.js';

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
        expect(view?.rows).toEqual([{ label: 'Network', value: 'EVM' }]);
        expect(view?.warnings).toEqual([]);
    });

    it('decodes hex so the user reads text rather than bytes', () => {
        const view = describeWalletApproval(messageAction({ chain: 'evm', message: '0x68656c6c6f' }));
        expect(view?.payload).toBe('hello');
    });

    it('names the Solana wallet when that is the one signing', () => {
        expect(describeWalletApproval(messageAction({ chain: 'solana', message: 'hi' }))?.headline).toContain(
            'Firefly Solana wallet',
        );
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
        expect(view?.payload).toContain('Hello, Bob!');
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
        expect(view?.summary).toBe('Send 0.05 ETH to 0x1111…1111');
        expect(view?.rows).toEqual(
            expect.arrayContaining([
                { label: 'Value', value: '0.05 ETH' },
                { label: 'Action', value: 'Send 0.05 ETH to 0x1111…1111' },
                { label: 'Chain', value: 'Sepolia (testnet — no real value)' },
                { label: 'From', value: '0xf178…F162' },
                { label: 'To', value: '0x1111…1111' },
                { label: 'Nonce', value: '3' },
                { label: 'Gas at most', value: '0.0000315 ETH' },
            ]),
        );
    });

    it('does not let a signature read as harmless just because nothing is broadcast', () => {
        const view = describeWalletApproval(txAction('firefly_wallet_sign_transaction', SEPOLIA_SEND));
        expect(view?.headline).toContain('not broadcast now');
        expect(view?.headline).toContain('can broadcast it later');
    });

    it('formats an ERC-20 transfer with 18 decimals when the token is unknown', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                value: '0x0',
                data: '0xa9059cbb000000000000000000000000111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000b1a2bc2ec50000',
            }),
        );

        expect(view?.summary).toBe('Transfer 0.05 of the token at 0x1111…1111 to 0x1111…1111');
        expect(view?.rows.find((row) => row.label === 'Amount')?.value).toBe('0.05 tokens');
        expect(JSON.stringify(view)).not.toContain('50000000000000000');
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

        expect(view?.summary).toBe('Transfer 1 USDC to 0x1111…1111');
        expect(view?.rows.find((row) => row.label === 'Amount')?.value).toBe('1 USDC');
    });

    it('prefers token metadata from the tool input over the well-known table', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', {
                ...SEPOLIA_SEND,
                value: '0x0',
                symbol: 'MOCK',
                decimals: 8,
                data: '0xa9059cbb00000000000000000000000011111111111111111111111111111111111111110000000000000000000000000000000000000000000000000000000005f5e100',
            }),
        );

        expect(view?.summary).toBe('Transfer 1 MOCK to 0x1111…1111');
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

        expect(view?.warnings[0]).toContain('unlimited approval');
        expect(view?.rows.find((row) => row.label === 'Action')?.value).toContain('UNLIMITED');
        expect(view?.rows.find((row) => row.label === 'Chain')?.value).toBe('Ethereum');
    });

    it('shows the calldata it could not decode instead of pretending there is none', () => {
        const view = describeWalletApproval(
            txAction('firefly_wallet_send_transaction', { ...SEPOLIA_SEND, data: '0xdeadbeef' }),
        );

        expect(view?.payload).toBe('0xdeadbeef');
        expect(view?.warnings[0]).toContain('cannot be read off the transaction');
    });

    it('leaves out a field the request never carried rather than printing undefined', () => {
        const { nonce: _dropped, to: _alsoDropped, ...partial } = SEPOLIA_SEND;
        const view = describeWalletApproval(txAction('firefly_wallet_send_transaction', partial));

        expect(JSON.stringify(view)).not.toContain('undefined');
        expect(view?.rows.some((row) => row.label === 'Nonce')).toBe(false);
        expect(view?.rows.some((row) => row.label === 'To')).toBe(false);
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
