'use client';

import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { memo, type ReactNode, useCallback, useMemo, useState } from 'react';

import {
    catalogCompletedTodoPart,
    catalogPart,
    catalogScenario,
    isFileUpdate,
    isGitStatusBash,
    isLsMissingBash,
    isMultilineNewWrite,
    isOneLineWrite,
    isPnpmTestBash,
} from '#/components/catalog/product/chat/chatCatalogFixtures.js';
import { type DemoCallAnswer, demoCallToPart } from '#/components/catalog/product/chat/chatToolCallScenarios.js';

function noopRespond() {
    return;
}

function CardFrame({ children }: { children: ReactNode }) {
    return <div className="w-full">{children}</div>;
}

export const ToolCallCardRunningDemo = memo(function ToolCallCardRunningDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-search-running', 'web_search', 'running')}
                interactive
                isStreaming
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardSettledDemo = memo(function ToolCallCardSettledDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-quote-settled', 'crypto_quotes_latest', 'success')}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardErrorDemo = memo(function ToolCallCardErrorDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-fetch-error', 'web_fetch', 'error', {
                    match: (scenario) => scenario.outcome === 'error',
                })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardRedirectDemo = memo(function ToolCallCardRedirectDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={{
                    type: 'dynamic-tool',
                    toolCallId: 'catalog-fetch-redirect',
                    toolName: 'web_fetch',
                    state: 'output-error',
                    input: { url: 'https://app.ens.domains/suji.eth' },
                    errorText:
                        'Request redirected to https://app.ens.domains/suji.eth. Call web_fetch again with that URL.',
                }}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardDeniedDemo = memo(function ToolCallCardDeniedDemo() {
    const part = catalogPart('catalog-search-denied', 'web_search', 'success');
    return (
        <CardFrame>
            <ToolCallCard
                part={{
                    ...part,
                    state: 'output-denied',
                    output: undefined,
                    approval: { id: 'req-search', reason: 'Denied' },
                }}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardBashErrorDemo = memo(function ToolCallCardBashErrorDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={{
                    type: 'dynamic-tool',
                    toolCallId: 'catalog-bash-error',
                    toolName: 'bash',
                    state: 'output-error',
                    input: { command: 'curl -f https://example.invalid' },
                    errorText: 'curl: (6) Could not resolve host: example.invalid',
                }}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardBashRunningDemo = memo(function ToolCallCardBashRunningDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-bash-running', 'bash', 'running', { match: isGitStatusBash })}
                interactive
                isStreaming
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardFileRunningDemo = memo(function ToolCallCardFileRunningDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-write-running', 'write_file', 'running', { match: isMultilineNewWrite })}
                interactive
                isStreaming
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardEtherscanRunningDemo = memo(function ToolCallCardEtherscanRunningDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-etherscan-running', 'etherscan_request', 'running')}
                interactive
                isStreaming
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardBashDemo = memo(function ToolCallCardBashDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-bash-settled', 'bash', 'success', { match: isGitStatusBash })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardBashStackDemo = memo(function ToolCallCardBashStackDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-bash-stack-status', 'bash', 'success', { match: isGitStatusBash })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
            <ToolCallCard
                part={catalogPart('catalog-bash-stack-test', 'bash', 'success', { match: isPnpmTestBash })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
            <ToolCallCard
                part={catalogPart('catalog-bash-stack-ls', 'bash', 'success', { match: isLsMissingBash })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardFileDemo = memo(function ToolCallCardFileDemo() {
    const scenario = catalogScenario('write_file', isFileUpdate);
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-write-file', 'write_file', 'success', { match: isFileUpdate })}
                interactive={false}
                isStreaming={false}
                previousFileContent={scenario.previousFileContent}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardFileOneLineDemo = memo(function ToolCallCardFileOneLineDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-write-oneline', 'write_file', 'success', { match: isOneLineWrite })}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardTodoDemo = memo(function ToolCallCardTodoDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-todo', 'todo', 'success')}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardTodoCompleteDemo = memo(function ToolCallCardTodoCompleteDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogCompletedTodoPart('catalog-todo-complete')}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});

export const ToolCallCardAskDemo = memo(function ToolCallCardAskDemo() {
    const [answer, setAnswer] = useState<DemoCallAnswer | undefined>();
    const part = useMemo(
        () =>
            catalogPart('catalog-ask', 'ask_question', answer ? 'success' : 'question', {
                answer,
            }),
        [answer],
    );
    const onRespond = useCallback((response: { requestId: string; optionId?: string; text?: string }) => {
        setAnswer({ optionId: response.optionId, text: response.text });
    }, []);

    return (
        <CardFrame>
            <ToolCallCard part={part} interactive isStreaming={false} onRespond={onRespond} />
            {answer ? (
                <button
                    type="button"
                    className="mt-3 rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                    onClick={() => setAnswer(undefined)}
                >
                    Reset
                </button>
            ) : null}
        </CardFrame>
    );
});

const USDC_SEND_INPUT = {
    chain_id: 1,
    from: '0xf17879A84780701532502c0053afB5513623F162',
    to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    value: '0x0',
    nonce: 3,
    gas_limit: '0x5208',
    max_fee_per_gas: '0x59682f00',
    data: `0xa9059cbb${'0'.repeat(24)}${'11'.repeat(20)}${'0'.repeat(58)}0f4240`,
};

const WalletHitlDemo = memo(function WalletHitlDemo({
    id,
    toolName,
    extraInput,
}: {
    id: string;
    toolName: string;
    extraInput?: unknown;
}) {
    const [answer, setAnswer] = useState<DemoCallAnswer | undefined>();
    const [denied, setDenied] = useState(false);
    const state = denied ? 'denied' : answer ? 'success' : 'approval';
    const part = useMemo(() => {
        if (extraInput !== undefined) {
            return demoCallToPart({
                id,
                scenario: {
                    toolName,
                    durationMs: [400, 800],
                    outcome: 'approval',
                    input: extraInput,
                },
                state,
                answer,
            });
        }
        return catalogPart(id, toolName, state, { answer });
    }, [answer, extraInput, id, state, toolName]);
    const onRespond = useCallback((response: { requestId: string; optionId?: string; text?: string }) => {
        if (response.optionId === 'deny') {
            setDenied(true);
            setAnswer(undefined);
            return;
        }
        setDenied(false);
        setAnswer({ optionId: response.optionId, text: response.text });
    }, []);

    return (
        <CardFrame>
            <ToolCallCard part={part} interactive isStreaming={false} onRespond={onRespond} />
            {answer || denied ? (
                <button
                    type="button"
                    className="mt-3 rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                    onClick={() => {
                        setAnswer(undefined);
                        setDenied(false);
                    }}
                >
                    Reset
                </button>
            ) : null}
        </CardFrame>
    );
});

export const ToolCallCardWalletDemo = memo(function ToolCallCardWalletDemo() {
    return <WalletHitlDemo id="catalog-sign-message" toolName="firefly_wallet_sign_message" />;
});

export const ToolCallCardWalletTypedDemo = memo(function ToolCallCardWalletTypedDemo() {
    return <WalletHitlDemo id="catalog-sign-typed" toolName="firefly_wallet_sign_typed_data" />;
});

export const ToolCallCardWalletSendDemo = memo(function ToolCallCardWalletSendDemo() {
    return (
        <WalletHitlDemo
            id="catalog-send-usdc"
            toolName="firefly_wallet_send_transaction"
            extraInput={USDC_SEND_INPUT}
        />
    );
});

export const ToolCallCardWalletDeniedDemo = memo(function ToolCallCardWalletDeniedDemo() {
    return (
        <CardFrame>
            <ToolCallCard
                part={catalogPart('catalog-sign-denied', 'firefly_wallet_sign_message', 'denied')}
                interactive={false}
                isStreaming={false}
                onRespond={noopRespond}
            />
        </CardFrame>
    );
});
