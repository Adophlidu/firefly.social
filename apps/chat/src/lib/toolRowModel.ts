import { summarizeToolResult } from '#/lib/toolResultSummary.js';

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

const TOOL_TITLES: Record<string, string> = {
    okx_request: 'OKX Request',
};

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

function humanizeToolName(name: string): string {
    const titled = TOOL_TITLES[name];
    if (titled) return titled;
    return name
        .replace(/^firefly_/, '')
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

export interface ToolRowModel {
    variant: ToolRowVariant;
    icon: ToolRowIcon;
    title: string;
    summary: string | null;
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
        title: humanizeToolName(toolName),
        summary: summarizeToolResult(toolName, input, output),
        errorSummary: errorText ? firstLine(errorText) : null,
    };
}

/** Collapsed-row detail: result sentence once it returns, error if it failed. */
export function toolRowDetail(model: ToolRowModel): string | null {
    return model.errorSummary ?? model.summary;
}
