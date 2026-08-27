'use client';

import { describeWalletApproval, type WalletTokenInfo, type WalletTokenRequest } from '@dimensiondev/ui/walletApproval';
import { WalletToolResult, WalletToolResultStatus } from '@dimensiondev/ui/WalletToolResult';
import { memo, type ReactNode } from 'react';

const MAIL = {
    domain: { name: 'Ether Mail', chainId: 1, verifyingContract: '0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC' },
    types: { Mail: [{ name: 'contents', type: 'string' }] },
    primaryType: 'Mail',
    message: { contents: 'Hello, Bob!' },
};

const PERMIT = {
    domain: { name: 'USD Coin', chainId: 1, verifyingContract: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
    types: { Permit: [{ name: 'spender', type: 'address' }] },
    primaryType: 'Permit',
    message: { spender: '0x1111111111111111111111111111111111111111', value: '1000000' },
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

const USDC_SEND = {
    chain_id: 1,
    from: '0xf17879A84780701532502c0053afB5513623F162',
    to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    value: '0x0',
    nonce: 3,
    gas_limit: '0x5208',
    max_fee_per_gas: '0x59682f00',
    data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${'0'.repeat(58)}0f4240`,
};

const LIMITED_APPROVE = {
    ...USDC_SEND,
    data: `0x095ea7b3${'0'.repeat(24)}${'22'.repeat(20)}${'0'.repeat(58)}0f4240`,
};

const UNLIMITED_APPROVE = {
    ...USDC_SEND,
    data: `0x095ea7b3${'0'.repeat(24)}${'22'.repeat(20)}${'f'.repeat(64)}`,
};

const UNKNOWN_APPROVE = {
    ...LIMITED_APPROVE,
    to: '0x3333333333333333333333333333333333333333',
};

const DEPLOY = {
    chain_id: 1,
    from: '0xf17879A84780701532502c0053afB5513623F162',
    value: '0x0',
    nonce: 3,
    gas_limit: '0x30d40',
    max_fee_per_gas: '0x59682f00',
    data: `0x6080604052${'aa'.repeat(120)}`,
};

async function resolveMockToken(request: WalletTokenRequest): Promise<WalletTokenInfo> {
    await new Promise((resolve) => {
        setTimeout(resolve, 1200);
    });
    return {
        address: request.address,
        symbol: 'MOCK',
        name: 'Mock Token',
        decimals: 18,
        named: true,
    };
}

function DemoCard({
    toolName,
    input,
    children,
    loading,
    resolveToken,
}: {
    toolName: string;
    input: unknown;
    children?: ReactNode;
    loading?: boolean;
    resolveToken?: (request: WalletTokenRequest) => Promise<WalletTokenInfo | null>;
}) {
    const view = describeWalletApproval({ toolName, input });
    if (!view) return null;

    return (
        <div className="w-full">
            <WalletToolResult view={view} loading={loading} resolveToken={resolveToken}>
                {children ?? <ApproveDenyFooter />}
            </WalletToolResult>
        </div>
    );
}

function ApproveDenyFooter() {
    return (
        <div className="grid grid-cols-2 gap-2">
            <button type="button" className="rounded-xl bg-main px-3 py-2 text-sm font-bold text-primaryBottom">
                Approve
            </button>
            <button type="button" className="rounded-xl bg-danger px-3 py-2 text-sm font-bold text-primaryBottom">
                Deny
            </button>
        </div>
    );
}

export const WalletToolResultSignMessageDemo = memo(function WalletToolResultSignMessageDemo() {
    return (
        <DemoCard toolName="firefly_wallet_sign_message" input={{ chain: 'evm', message: 'Sign in to example.com' }} />
    );
});

export const WalletToolResultSignMessageSolanaDemo = memo(function WalletToolResultSignMessageSolanaDemo() {
    return (
        <DemoCard
            toolName="firefly_wallet_sign_message"
            input={{ chain: 'solana', message: 'Authorize this Solana session' }}
        />
    );
});

export const WalletToolResultSignHashDemo = memo(function WalletToolResultSignHashDemo() {
    return <DemoCard toolName="firefly_wallet_sign_message" input={{ chain: 'evm', message: `0x${'a'.repeat(64)}` }} />;
});

export const WalletToolResultTypedDataDemo = memo(function WalletToolResultTypedDataDemo() {
    return <DemoCard toolName="firefly_wallet_sign_typed_data" input={{ typed_data: MAIL }} />;
});

export const WalletToolResultPermitDemo = memo(function WalletToolResultPermitDemo() {
    return <DemoCard toolName="firefly_wallet_sign_typed_data" input={{ typed_data: PERMIT }} />;
});

export const WalletToolResultSendDemo = memo(function WalletToolResultSendDemo() {
    return <DemoCard toolName="firefly_wallet_send_transaction" input={USDC_SEND} />;
});

export const WalletToolResultSignTxDemo = memo(function WalletToolResultSignTxDemo() {
    return <DemoCard toolName="firefly_wallet_sign_transaction" input={SEPOLIA_SEND} />;
});

export const WalletToolResultApproveDemo = memo(function WalletToolResultApproveDemo() {
    return <DemoCard toolName="firefly_wallet_send_transaction" input={LIMITED_APPROVE} />;
});

export const WalletToolResultUnlimitedApproveDemo = memo(function WalletToolResultUnlimitedApproveDemo() {
    return <DemoCard toolName="firefly_wallet_send_transaction" input={UNLIMITED_APPROVE} />;
});

export const WalletToolResultDeployDemo = memo(function WalletToolResultDeployDemo() {
    return <DemoCard toolName="firefly_wallet_send_transaction" input={DEPLOY} />;
});

export const WalletToolResultLoadingDemo = memo(function WalletToolResultLoadingDemo() {
    return <DemoCard toolName="firefly_wallet_send_transaction" input={UNKNOWN_APPROVE} loading />;
});

export const WalletToolResultTokenLookupDemo = memo(function WalletToolResultTokenLookupDemo() {
    return (
        <DemoCard toolName="firefly_wallet_send_transaction" input={UNKNOWN_APPROVE} resolveToken={resolveMockToken} />
    );
});

export const WalletToolResultSettledDemo = memo(function WalletToolResultSettledDemo() {
    const input = { chain: 'evm', message: 'Sign in to example.com' };
    return (
        <div className="flex flex-col gap-4">
            <DemoCard toolName="firefly_wallet_sign_message" input={input}>
                <WalletToolResultStatus denied={false} label="Approve" />
            </DemoCard>
            <DemoCard toolName="firefly_wallet_sign_message" input={input}>
                <WalletToolResultStatus denied label="Deny" />
            </DemoCard>
        </div>
    );
});
