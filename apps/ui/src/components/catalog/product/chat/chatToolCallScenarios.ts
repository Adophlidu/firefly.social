import type { ChatInputOption, ChatToolPart } from '@dimensiondev/ui/chatToolTypes';

type DemoCallOutcome = 'success' | 'error' | 'denied' | 'approval' | 'question';

export interface ChatToolCallScenario {
    readonly toolName: string;
    readonly durationMs: readonly [number, number];
    readonly outcome: DemoCallOutcome;
    readonly input?: unknown;
    readonly output?: unknown;
    readonly errorText?: string;
    readonly previousFileContent?: string | null;
    readonly question?: {
        readonly prompt: string;
        readonly options: readonly ChatInputOption[];
        readonly allowFreeform?: boolean;
    };
}

function between(min: number, max: number): readonly [number, number] {
    return [min, max];
}

const LOCAL = between(300, 1_100);
const BASH_QUICK = between(400, 1_400);
const BASH_SLOW = between(2_000, 4_500);
const HITL = between(400, 800);
const NETWORK = between(2_800, 6_500);
const NETWORK_SLOW = between(4_000, 9_000);
const EXPLORER = between(3_500, 8_000);
const SANDBOX = between(5_000, 11_000);
const FETCH_TIMEOUT = between(6_000, 12_000);

const APPROVE_OPTIONS: readonly ChatInputOption[] = [
    { id: 'approve', label: 'Approve' },
    { id: 'deny', label: 'Deny', style: 'danger' },
];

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
    data: '0xa9059cbb000000000000000000000000111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000b1a2bc2ec50000',
};

const QUOTE_CARD = `export function QuoteCard({ symbol }: { symbol: string }) {
    return <p className="text-sm text-second">{symbol}</p>;
}
`;

const TOOL_ROW_BEFORE = `    get_cast: () => t\`Get Cast\`,
    get_tweet: () => t\`Get Status\`,
    search_users: () => t\`Search Users\`,
`;

const TOOL_ROW_AFTER = `    get_cast: () => t\`Get Cast\`,
    get_tweet: () => t\`Get Tweet\`,
    search_users: () => t\`Search Users\`,
`;

/** One fixture per chat tool row, plus error / HITL / result-card variants. */
export function createChatToolCallDeck(): ChatToolCallScenario[] {
    return [
        {
            toolName: 'crypto_quotes_latest',
            durationMs: NETWORK,
            outcome: 'success',
            input: { symbol: 'ETH' },
            output: { symbol: 'ETH', price: 3412.2 },
        },
        {
            toolName: 'get_crypto_metadata',
            durationMs: NETWORK,
            outcome: 'success',
            input: { symbol: 'AAVE' },
            output: { name: 'Aave' },
        },
        {
            toolName: 'exchange_info',
            durationMs: NETWORK,
            outcome: 'success',
            input: { name: 'binance' },
            output: { name: 'Binance', pairs: Array.from({ length: 412 }) },
        },
        {
            toolName: 'fear_and_greed_latest',
            durationMs: NETWORK,
            outcome: 'success',
            output: { value: 64, classification: 'Greed' },
        },
        {
            toolName: 'search_markets',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { query: 'ETH price September' },
            output: { results: Array.from({ length: 8 }) },
        },
        {
            toolName: 'etherscan_request',
            durationMs: EXPLORER,
            outcome: 'success',
            input: { chainid: '1', address: '0x1a2b3c4d5e6f7890abcdef1234567890abcdef9f3d' },
            output: { ok: true },
        },
        {
            toolName: 'etherscan_request',
            durationMs: EXPLORER,
            outcome: 'success',
            input: {
                chainid: '137',
                txhash: '0x88aabbccddeeff00112233445566778899aabbccddeeff0011223344556677c10d',
            },
            output: { ok: true },
        },
        {
            toolName: 'erc20_allowance',
            durationMs: NETWORK,
            outcome: 'success',
            input: { symbol: 'USDC' },
            output: { symbol: 'USDC', allowance: 'unlimited' },
        },
        {
            toolName: 'evm_transaction_rescue',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { hash: '0xb1a2bc2ec50000aabbccddeeff00112233445566778899aabbccddeeff0011' },
            output: { replaced: '24 gwei' },
        },
        {
            toolName: 'uniswap_v3_liquidity',
            durationMs: EXPLORER,
            outcome: 'success',
            input: { symbol: 'ETH/USDC' },
            output: { symbol: 'ETH/USDC', fee: '0.05%' },
        },
        {
            toolName: 'okx_request',
            durationMs: NETWORK,
            outcome: 'success',
            input: { operation: 'dex_market_price' },
            output: { ok: true },
        },
        {
            toolName: 'defillama_request',
            durationMs: NETWORK,
            outcome: 'success',
            input: { operation: 'protocol', params: { protocol: 'Aave' } },
            output: { ok: true },
        },
        {
            toolName: 'defillama_request',
            durationMs: NETWORK,
            outcome: 'success',
            input: { operation: 'yield_pools', params: { chain: 'Base', limit: '10' } },
            output: { pools: Array.from({ length: 10 }) },
        },
        {
            toolName: 'okx_swap',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { instId: 'ETH-USDT' },
            output: { instId: 'ETH-USDT', quote: 'ready' },
        },
        {
            toolName: 'search_identity',
            durationMs: NETWORK,
            outcome: 'success',
            input: { keyword: 'sujiyan' },
            output: {
                list: [
                    { twitter: [{ handle: 'sujiyan', hit: true }] },
                    { farcaster: [{ handle: 'dwr', name: 'Dan', hit: true }] },
                    { ens: [{ name: 'vitalik.eth', hit: true }] },
                ],
            },
        },
        {
            toolName: 'firefly_get_account_connection',
            durationMs: NETWORK,
            outcome: 'success',
            input: { address: '0x1234567890abcdef1234567890abcdef12345678' },
            output: { list: [1, 2, 3] },
        },
        {
            toolName: 'farcaster_get_profile',
            durationMs: NETWORK,
            outcome: 'success',
            input: { handle: 'dwr.eth' },
            output: { handle: 'dwr.eth' },
        },
        {
            toolName: 'farcaster_get_cast_search',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { keyword: 'firefly' },
            output: { casts: Array.from({ length: 20 }) },
        },
        {
            toolName: 'farcaster_get_feed',
            durationMs: NETWORK,
            outcome: 'success',
            input: { handle: 'dwr.eth' },
            output: { casts: Array.from({ length: 25 }) },
        },
        {
            toolName: 'farcaster_get_followers',
            durationMs: NETWORK,
            outcome: 'success',
            input: { fid: '966' },
            output: { followers: Array.from({ length: 40 }) },
        },
        {
            toolName: 'lens_get_profile',
            durationMs: NETWORK,
            outcome: 'success',
            input: { handle: 'stani' },
            output: { handle: 'stani' },
        },
        {
            toolName: 'lens_get_posts',
            durationMs: NETWORK,
            outcome: 'success',
            input: { handle: 'stani' },
            output: { posts: Array.from({ length: 12 }) },
        },
        {
            toolName: 'twitter_get_tweet',
            durationMs: NETWORK,
            outcome: 'success',
            input: { query: '1890123456789012345' },
            output: { title: '1890123456789012345' },
        },
        {
            toolName: 'twitter_search_tweets',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { query: 'firefly wallet' },
            output: { results: Array.from({ length: 15 }) },
        },
        {
            toolName: 'twitter_search_users',
            durationMs: NETWORK,
            outcome: 'success',
            input: { query: 'vitalik' },
            output: { username: 'vitalik' },
        },
        {
            toolName: 'firefly_wallet_list',
            durationMs: NETWORK,
            outcome: 'success',
            output: {
                count: 4,
                wallets: [
                    { address: '0x1234567890abcdef1234567890abcdef12345678', chainType: 'ethereum' },
                    { address: '7xKXtdkJwS5rxNrL34cRSuNg1DVupFjheW4Sft9uK7R', chainType: 'solana' },
                    { address: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd', chainType: 'ethereum' },
                    { address: '9xKXtdkJwS5rxNrL34cRSuNg1DVupFjheW4Sft9uK7R', chainType: 'solana' },
                ],
            },
        },
        {
            toolName: 'firefly_wallet_balance',
            durationMs: NETWORK,
            outcome: 'success',
            input: { address: '0x1234567890abcdef1234567890abcdef12345678' },
            output: '1.284 ETH',
        },
        {
            toolName: 'firefly_wallet_transactions',
            durationMs: NETWORK,
            outcome: 'success',
            input: { address: '0x1234567890abcdef1234567890abcdef12345678' },
            output: { transactions: Array.from({ length: 20 }) },
        },
        {
            toolName: 'firefly_wallet_sign_message',
            durationMs: HITL,
            outcome: 'approval',
            input: { chain: 'evm', message: 'Sign in to example.com' },
        },
        {
            toolName: 'firefly_wallet_sign_typed_data',
            durationMs: HITL,
            outcome: 'approval',
            input: { typed_data: MAIL },
        },
        {
            toolName: 'firefly_wallet_sign_transaction',
            durationMs: HITL,
            outcome: 'approval',
            input: SEPOLIA_SEND,
        },
        {
            toolName: 'firefly_wallet_send_transaction',
            durationMs: HITL,
            outcome: 'approval',
            input: SEPOLIA_SEND,
        },
        {
            toolName: 'web_search',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { query: 'firefly wallet' },
            output: { results: Array.from({ length: 8 }) },
        },
        {
            toolName: 'grep',
            durationMs: LOCAL,
            outcome: 'success',
            input: { pattern: 'summarizeToolResult' },
            output: { matchCount: 3 },
        },
        {
            toolName: 'glob',
            durationMs: LOCAL,
            outcome: 'success',
            input: { pattern: '*.ts' },
            output: { count: 2 },
        },
        {
            toolName: 'web_fetch',
            durationMs: NETWORK_SLOW,
            outcome: 'success',
            input: { url: 'https://docs.firefly.social/chat' },
            output: { url: 'https://docs.firefly.social/chat' },
        },
        {
            toolName: 'web_fetch',
            durationMs: FETCH_TIMEOUT,
            outcome: 'error',
            input: { url: 'https://example.com' },
            errorText: 'Timed out\nThe origin did not respond within 30s.',
        },
        {
            toolName: 'image_context',
            durationMs: NETWORK,
            outcome: 'success',
            input: { path: 'chart.png' },
            output: { title: 'chart.png · ETH/USD 4h' },
        },
        {
            toolName: 'sandbox_preview',
            durationMs: SANDBOX,
            outcome: 'success',
            input: { port: 3000 },
            output: { url: 'https://sb-1uw01wtihd93.vercel.run/page' },
        },
        {
            toolName: 'bash',
            durationMs: BASH_QUICK,
            outcome: 'success',
            input: { command: 'git status --short', description: 'See dirty files' },
            output: {
                stdout: ' M apps/chat/src/components/AssistantMessage.tsx\n?? apps/ui/src/components/catalog/ChatToolCallsDemo.tsx',
                exitCode: 0,
            },
        },
        {
            toolName: 'bash',
            durationMs: BASH_SLOW,
            outcome: 'success',
            input: { command: 'pnpm test --filter=@dimensiondev/firefly-chat', description: 'Run chat unit tests' },
            output: {
                stdout: '✓ tests/toolRowModel.test.ts (18)\n✓ tests/turnTimeline.test.ts (16)',
                stderr: 'warning: extra peer dependency',
                exitCode: 0,
            },
        },
        {
            toolName: 'bash',
            durationMs: LOCAL,
            outcome: 'success',
            input: { command: 'ls /missing' },
            output: { stderr: 'ls: /missing: No such file or directory', exitCode: 1 },
        },
        {
            toolName: 'read_file',
            durationMs: LOCAL,
            outcome: 'success',
            input: { filePath: '/workspace/packages/ui/src/toolRowModel.ts' },
            output: { path: '/workspace/packages/ui/src/toolRowModel.ts' },
        },
        {
            toolName: 'write_file',
            durationMs: BASH_QUICK,
            outcome: 'success',
            input: {
                filePath: '/workspace/VERSION',
                content: '1.4.0',
                description: 'Bump version',
            },
            output: { existed: false, path: '/workspace/VERSION' },
        },
        {
            toolName: 'write_file',
            durationMs: BASH_QUICK,
            outcome: 'success',
            input: {
                filePath: '/workspace/apps/chat/src/components/QuoteCard.tsx',
                content: QUOTE_CARD,
                description: 'New quote row',
            },
            output: { existed: false, path: '/workspace/apps/chat/src/components/QuoteCard.tsx' },
        },
        {
            toolName: 'write_file',
            durationMs: BASH_QUICK,
            outcome: 'success',
            input: {
                filePath: '/workspace/packages/ui/src/toolRowModel.ts',
                content: TOOL_ROW_AFTER,
                description: 'Title for get_tweet',
            },
            output: { existed: true, path: '/workspace/packages/ui/src/toolRowModel.ts' },
            previousFileContent: TOOL_ROW_BEFORE,
        },
        {
            toolName: 'todo',
            durationMs: LOCAL,
            outcome: 'success',
            input: {
                todos: [
                    { content: 'Look up ETH quote', status: 'completed' },
                    { content: 'Check wallet allowance', status: 'completed' },
                    { content: 'Draft the swap plan', status: 'in_progress' },
                    { content: 'Ask which venue to use', status: 'pending' },
                ],
            },
            output: {
                counts: { cancelled: 0, completed: 2, in_progress: 1, pending: 1, total: 4 },
                todos: [
                    { content: 'Look up ETH quote', status: 'completed' },
                    { content: 'Check wallet allowance', status: 'completed' },
                    { content: 'Draft the swap plan', status: 'in_progress' },
                    { content: 'Ask which venue to use', status: 'pending' },
                ],
            },
        },
        {
            toolName: 'load_skill',
            durationMs: LOCAL,
            outcome: 'success',
            input: { name: 'farcaster-and-lens' },
            output: '# Skill\n\nQuery Farcaster and Lens.',
        },
        {
            toolName: 'ask_question',
            durationMs: HITL,
            outcome: 'question',
            question: {
                prompt: 'Which venue should I use for the ETH swap?',
                allowFreeform: true,
                options: [
                    { id: 'okx', label: 'OKX' },
                    { id: 'uniswap', label: 'Uniswap' },
                    { id: 'other', label: 'Somewhere else' },
                ],
            },
            input: { prompt: 'Which venue should I use for the ETH swap?' },
        },
        {
            toolName: 'firefly_wallet_sign_message',
            durationMs: HITL,
            outcome: 'denied',
            input: { chain: 'evm', message: 'Connect to a dapp you have not seen before.' },
            errorText: 'Denied',
        },
    ];
}

function isConfirmScenario(scenario: ChatToolCallScenario): boolean {
    return scenario.outcome === 'approval' || scenario.outcome === 'question';
}

/** Auto-played fixtures: never includes cards that wait for the user. */
export function createAutoChatToolCallDeck(): ChatToolCallScenario[] {
    return createChatToolCallDeck().filter(
        (scenario) => scenario.outcome === 'success' || scenario.outcome === 'error',
    );
}

/** Confirmation fixtures the catalog user picks by hand. */
export function createConfirmChatToolCallDeck(): ChatToolCallScenario[] {
    return createChatToolCallDeck().filter(isConfirmScenario);
}

export function shuffleDeck<T>(items: readonly T[], random = Math.random): T[] {
    const next = items.slice();
    for (let index = next.length - 1; index > 0; index -= 1) {
        const swapWith = Math.floor(random() * (index + 1));
        const current = next[index];
        const other = next[swapWith];
        if (current === undefined || other === undefined) continue;
        next[index] = other;
        next[swapWith] = current;
    }

    return next;
}

export function pickDuration(range: readonly [number, number], random = Math.random): number {
    const [min, max] = range;
    return Math.round(min + random() * (max - min));
}

export const CHAT_TOOL_CALL_FIXTURE_COUNT = createChatToolCallDeck().length;

export interface DemoCallAnswer {
    readonly optionId?: string;
    readonly text?: string;
}

export type DemoCallState = 'running' | 'success' | 'error' | 'denied' | 'approval' | 'question';

function isHitlOutcome(outcome: DemoCallOutcome): boolean {
    return outcome === 'approval' || outcome === 'question' || outcome === 'denied';
}

function requestIdFor(callId: string): string {
    return `req-${callId}`;
}

/** Eve-shaped tool part the live ToolCallCard already consumes on /chat. */
export function demoCallToPart(call: {
    readonly id: string;
    readonly scenario: ChatToolCallScenario;
    readonly state: DemoCallState;
    readonly answer?: DemoCallAnswer;
    readonly errorText?: string;
}): ChatToolPart {
    const { scenario } = call;
    const requestId = requestIdFor(call.id);
    const question = scenario.question;
    const hitl = isHitlOutcome(scenario.outcome);

    if (hitl) {
        const pending = call.state === 'approval' || call.state === 'question';
        const denied = call.state === 'denied';
        const options = question?.options ?? APPROVE_OPTIONS;
        return {
            type: 'dynamic-tool',
            toolCallId: call.id,
            toolName: scenario.toolName,
            state: pending ? 'approval-requested' : denied ? 'output-denied' : 'approval-responded',
            input: question ? { prompt: question.prompt, options: question.options } : scenario.input,
            approval: denied
                ? { id: requestId, reason: call.errorText ?? scenario.errorText ?? 'Denied' }
                : { id: requestId },
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: scenario.toolName,
                    inputRequest: question
                        ? {
                              kind: 'question',
                              prompt: question.prompt,
                              requestId,
                              allowFreeform: question.allowFreeform,
                              options: question.options,
                          }
                        : {
                              kind: 'tool-approval',
                              prompt: `Approve tool call: ${scenario.toolName}`,
                              requestId,
                              options,
                              action: { toolName: scenario.toolName, input: scenario.input },
                          },
                    ...(call.answer ? { inputResponse: call.answer } : {}),
                },
            },
        };
    }

    if (call.state === 'running') {
        return {
            type: 'dynamic-tool',
            toolCallId: call.id,
            toolName: scenario.toolName,
            state: 'input-available',
            input: scenario.input,
        };
    }

    if (call.state === 'error') {
        return {
            type: 'dynamic-tool',
            toolCallId: call.id,
            toolName: scenario.toolName,
            state: 'output-error',
            input: scenario.input,
            errorText: call.errorText ?? scenario.errorText ?? 'Failed',
        };
    }

    return {
        type: 'dynamic-tool',
        toolCallId: call.id,
        toolName: scenario.toolName,
        state: 'output-available',
        input: scenario.input,
        output: scenario.output,
    };
}
