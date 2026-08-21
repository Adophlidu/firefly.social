import { t } from '@lingui/core/macro';

import { summarizeToolResult, toolResultHref } from '#/lib/toolResultSummary.js';

/**
 * Pure derivation for the tool-call summary row: which visual variant a tool
 * belongs to, a one-line schema-aware summary, and a one-line error.
 * The collapsed row shows the humanized tool name on the left and a live
 * detail on the right — a short phrase while the call is in flight, a
 * result sentence once it arrives, or the error message if it fails.
 */

export type ToolRowVariant = 'market' | 'chain' | 'trade' | 'social' | 'wallet' | 'search' | 'read' | 'others';

/** Per-tool glyph when the variant icon is not specific enough. */
export type ToolRowIcon =
    | ToolRowVariant
    | 'etherscan'
    | 'okx'
    | 'cli'
    | 'farcaster'
    | 'lens'
    | 'x'
    | 'sandbox'
    | 'readFile'
    | 'writeFile'
    | 'todo'
    | 'quotes'
    | 'metadata'
    | 'exchange'
    | 'sentiment'
    | 'markets'
    | 'allowance'
    | 'rescue'
    | 'liquidity'
    | 'identity'
    | 'connection'
    | 'walletList'
    | 'walletTx'
    | 'signMessage'
    | 'signTypedData'
    | 'signTx'
    | 'sendTx'
    | 'grep'
    | 'glob'
    | 'image'
    | 'skill';

const TOOL_ICON_OVERRIDES: Record<string, ToolRowIcon> = {
    etherscan_request: 'etherscan',
    okx_request: 'okx',
    bash: 'cli',
    sandbox_preview: 'sandbox',
    read_file: 'readFile',
    write_file: 'writeFile',
    todo: 'todo',
    crypto_quotes_latest: 'quotes',
    get_crypto_metadata: 'metadata',
    exchange_info: 'exchange',
    fear_and_greed_latest: 'sentiment',
    search_markets: 'markets',
    erc20_allowance: 'allowance',
    evm_transaction_rescue: 'rescue',
    uniswap_v3_liquidity: 'liquidity',
    search_identity: 'identity',
    firefly_get_account_connection: 'connection',
    firefly_wallet_list: 'walletList',
    firefly_wallet_transactions: 'walletTx',
    firefly_wallet_sign_message: 'signMessage',
    firefly_wallet_sign_typed_data: 'signTypedData',
    firefly_wallet_sign_transaction: 'signTx',
    firefly_wallet_send_transaction: 'sendTx',
    grep: 'grep',
    glob: 'glob',
    image_context: 'image',
    load_skill: 'skill',
};

/**
 * Display titles. Callers must invoke these at render time so `t` sees the
 * active locale (same constraint as `getChatModelOptions`).
 */
const TOOL_TITLES: Record<string, () => string> = {
    search_identity: () => t`Search Identity`,
    load_skill: () => t`Load Skill`,
    etherscan_request: () => t`Etherscan Request`,
    okx_request: () => t`OKX Request`,
    bash: () => t`Bash`,
    sandbox_preview: () => t`Preview Site`,
    read_file: () => t`Read File`,
    write_file: () => t`Write File`,
    todo: () => t`Todo`,
    crypto_quotes_latest: () => t`Crypto Quotes`,
    get_crypto_metadata: () => t`Crypto Metadata`,
    exchange_info: () => t`Exchange Info`,
    fear_and_greed_latest: () => t`Fear and Greed`,
    search_markets: () => t`Search Markets`,
    erc20_allowance: () => t`ERC-20 Allowance`,
    evm_transaction_rescue: () => t`EVM Transaction Rescue`,
    uniswap_v3_liquidity: () => t`Uniswap V3 Liquidity`,
    firefly_get_account_connection: () => t`Account Connection`,
    firefly_wallet_list: () => t`Wallet List`,
    firefly_wallet_balance: () => t`Wallet Balance`,
    firefly_wallet_transactions: () => t`Wallet Transactions`,
    firefly_wallet_sign_message: () => t`Sign Message`,
    firefly_wallet_sign_typed_data: () => t`Sign Typed Data`,
    firefly_wallet_sign_transaction: () => t`Sign Transaction`,
    firefly_wallet_send_transaction: () => t`Send Transaction`,
    grep: () => t`Grep`,
    glob: () => t`Glob`,
    image_context: () => t`Image Context`,
    web_fetch: () => t`Web Fetch`,
    web_search: () => t`Web Search`,
    get_profile: () => t`Get Profile`,
    get_cast: () => t`Get Cast`,
    get_post: () => t`Get Post`,
    get_tweet: () => t`Get Tweet`,
    get_feed: () => t`Get Feed`,
    get_followers: () => t`Get Followers`,
    get_following: () => t`Get Following`,
    search_casts: () => t`Search Casts`,
    search_posts: () => t`Search Posts`,
    search_tweets: () => t`Search Tweets`,
    search_users: () => t`Search Users`,
    swap: () => t`Swap`,
};

const TOOL_PREFIX_BRANDS: Array<{ prefix: string; brand: string }> = [
    { prefix: 'farcaster_', brand: 'Farcaster' },
    { prefix: 'lens_', brand: 'Lens' },
    { prefix: 'twitter_', brand: 'X' },
    { prefix: 'okx_', brand: 'OKX' },
];

const TOOL_VARIANTS: Record<string, ToolRowVariant> = {
    crypto_quotes_latest: 'market',
    get_crypto_metadata: 'market',
    exchange_info: 'market',
    fear_and_greed_latest: 'market',
    search_markets: 'market',
    etherscan_request: 'chain',
    erc20_allowance: 'chain',
    evm_transaction_rescue: 'chain',
    uniswap_v3_liquidity: 'chain',
    okx_request: 'trade',
    search_identity: 'social',
    firefly_get_account_connection: 'social',
    firefly_wallet_list: 'wallet',
    firefly_wallet_balance: 'wallet',
    firefly_wallet_transactions: 'wallet',
    firefly_wallet_sign_message: 'wallet',
    firefly_wallet_sign_typed_data: 'wallet',
    firefly_wallet_sign_transaction: 'wallet',
    firefly_wallet_send_transaction: 'wallet',
    image_context: 'read',
    sandbox_preview: 'read',
    // Generic eve framework tools every agent gets for free (doc/api.md's own
    // Capabilities table only lists firefly_agent's custom tools, not these) —
    // classified the same way eve's own reference chat UI does (deepseek-harness's
    // tool-call-model.ts: web_fetch -> read, web_search/grep/glob -> search).
    web_fetch: 'read',
    web_search: 'search',
    grep: 'search',
    glob: 'search',
};

export function classifyTool(toolName: string): ToolRowVariant {
    const known = TOOL_VARIANTS[toolName];
    if (known) return known;
    if (toolName.startsWith('farcaster_') || toolName.startsWith('lens_') || toolName.startsWith('twitter_')) {
        return 'social';
    }
    if (toolName.startsWith('okx_')) return 'trade';
    return 'others';
}

export function resolveToolIcon(toolName: string): ToolRowIcon {
    const override = TOOL_ICON_OVERRIDES[toolName];
    if (override) return override;
    if (toolName.startsWith('farcaster_')) return 'farcaster';
    if (toolName.startsWith('lens_')) return 'lens';
    if (toolName.startsWith('twitter_')) return 'x';
    if (toolName.startsWith('okx_')) return 'okx';
    return classifyTool(toolName);
}

function firstLine(text: string): string {
    const nl = text.indexOf('\n');
    return (nl === -1 ? text : text.slice(0, nl)).trim();
}

function humanizeSnake(name: string): string {
    return name
        .split('_')
        .filter((word) => word.length > 0)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function isExistingFileWrite(output: unknown): boolean {
    if (typeof output === 'string') {
        const trimmed = output.trim();

        if (!trimmed.startsWith('{')) return false;

        try {
            return isExistingFileWrite(JSON.parse(trimmed) as unknown);
        } catch {
            return false;
        }
    }

    return (
        output !== null &&
        typeof output === 'object' &&
        !Array.isArray(output) &&
        (output as Record<string, unknown>).existed === true
    );
}

function translateToolTitle(name: string, output: unknown): string {
    if (name === 'write_file' && isExistingFileWrite(output)) return t`Update File`;

    const titled = TOOL_TITLES[name];
    if (titled) return titled();

    for (const { prefix, brand } of TOOL_PREFIX_BRANDS) {
        if (!name.startsWith(prefix)) continue;
        const rest = name.slice(prefix.length);
        const action = TOOL_TITLES[rest];
        return action ? `${brand} ${action()}` : `${brand} ${humanizeSnake(rest)}`;
    }

    return humanizeSnake(name.replace(/^firefly_/, ''));
}

export interface ToolRowModel {
    variant: ToolRowVariant;
    icon: ToolRowIcon;
    title: string;
    summary: string | null;
    summaryHref: string | null;
    errorSummary: string | null;
}

export function toolRowModel(
    toolName: string,
    input: unknown,
    output: unknown,
    errorText: string | undefined,
): ToolRowModel {
    return {
        variant: classifyTool(toolName),
        icon: resolveToolIcon(toolName),
        title: translateToolTitle(toolName, output),
        summary: summarizeToolResult(toolName, input, output),
        summaryHref: toolResultHref(toolName, input),
        errorSummary: errorText ? firstLine(errorText) : null,
    };
}

/** Collapsed-row detail: result sentence once it returns, error if it failed. */
export function toolRowDetail(model: ToolRowModel): string | null {
    return model.errorSummary ?? model.summary;
}
