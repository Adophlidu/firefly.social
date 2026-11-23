import { t } from '@lingui/core/macro';

import { canonicalToolName, SKILL_TOOL_NAME } from '#/skillTool.js';
import { summarizeToolResult, toolResultHref } from '#/toolResultSummary.js';

/**
 * Pure derivation for the tool-call summary row: which visual variant a tool
 * belongs to, a one-line schema-aware summary, and a one-line error.
 * The collapsed row shows the humanized tool name on the left and a live
 * detail on the right — a short phrase while the call is in flight, a
 * result sentence once it arrives, or Failed / Denied plus a one-line
 * reason if it fails.
 */

export type ToolRowVariant = 'market' | 'chain' | 'trade' | 'social' | 'wallet' | 'search' | 'read' | 'others';

/**
 * Display titles. Callers must invoke these at render time so `t` sees the
 * active locale (same constraint as `getChatModelOptions`).
 */
const TOOL_TITLES: Record<string, () => string> = {
    search_identity: () => t`Search Identity`,
    [SKILL_TOOL_NAME]: () => t`Load Skill`,
    ask_question: () => t`Ask Question`,
    etherscan_request: () => t`Etherscan Request`,
    okx_request: () => t`OKX Request`,
    defillama_request: () => t`DefiLlama Request`,
    bash: () => t`Bash`,
    sandbox_preview: () => t`Preview Site`,
    read_file: () => t`Read File`,
    write_file: () => t`Write File`,
    todo: () => t`Todo`,
    crypto_quotes_latest: () => t`Crypto Quotes`,
    crypto_price_history: () => t`Price History`,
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
    market_data: () => t`Market Data`,
    blockscout_transaction: () => t`Blockscout Transaction`,
    evm_rpc: () => t`EVM RPC`,
    okx_cex_market: () => t`OKX Market`,
    okx_cex_request: () => t`OKX Account`,
    okx_cex_connect: () => t`Connect OKX`,
    firefly_token_search: () => t`Token Search`,
    firefly_wallet_send_solana_transaction: () => t`Send Solana Transaction`,
    news_headlines: () => t`News Headlines`,
    polymarket_traders: () => t`Polymarket Traders`,
    polymarket_trader: () => t`Polymarket Trader`,
    opinion_markets: () => t`Opinion Markets`,
    prediction_categories: () => t`Prediction Categories`,
    perps_markets: () => t`Perps Markets`,
    firefly_articles: () => t`Articles`,
    rootdata_top_projects: () => t`RootData Top Projects`,
    rootdata_project: () => t`RootData Project`,
    rootdata_hot_people: () => t`RootData Hot People`,
    sandbox_allow_domain: () => t`Allow Domain`,
    remember: () => t`Remember`,
    forget: () => t`Forget`,
    list_memories: () => t`List Memories`,
    save_artifact: () => t`Save File`,
    skill_install: () => t`Install Skill`,
    skill_files: () => t`Skill Files`,
    skills__create: () => t`Save Skill`,
    skills__publish: () => t`Publish Skill`,
    skills__remove: () => t`Delete Skill`,
    skills__set_mode: () => t`Skill Mode`,
    skills__read: () => t`Read Skill`,
    skills__list: () => t`List Skills`,
};

const TOOL_PREFIX_BRANDS: Array<{ prefix: string; brand: string }> = [
    { prefix: 'farcaster_', brand: 'Farcaster' },
    { prefix: 'lens_', brand: 'Lens' },
    { prefix: 'twitter_', brand: 'X' },
    { prefix: 'okx_', brand: 'OKX' },
];

const TOOL_VARIANTS: Record<string, ToolRowVariant> = {
    crypto_quotes_latest: 'market',
    crypto_price_history: 'market',
    get_crypto_metadata: 'market',
    exchange_info: 'market',
    fear_and_greed_latest: 'market',
    search_markets: 'market',
    defillama_request: 'market',
    market_data: 'market',
    okx_cex_market: 'market',
    firefly_token_search: 'market',
    news_headlines: 'market',
    polymarket_traders: 'market',
    polymarket_trader: 'market',
    opinion_markets: 'market',
    prediction_categories: 'market',
    perps_markets: 'market',
    rootdata_top_projects: 'market',
    rootdata_project: 'market',
    rootdata_hot_people: 'social',
    blockscout_transaction: 'chain',
    evm_rpc: 'chain',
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
    firefly_wallet_send_solana_transaction: 'wallet',
    firefly_articles: 'read',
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
    const name = canonicalToolName(toolName);
    return {
        variant: classifyTool(name),
        title: translateToolTitle(name, output),
        summary: summarizeToolResult(name, input, output),
        summaryHref: toolResultHref(name, input),
        errorSummary: errorText ? firstLine(errorText) : null,
    };
}

/** Collapsed-row detail: result sentence once it returns, error if it failed. */
export function toolRowDetail(model: ToolRowModel): string | null {
    return model.errorSummary ?? model.summary;
}

/**
 * Tool errors written for the model (follow this redirect, call the tool
 * again), not for the user. The row should look like a settled call.
 */
export function isAgentInternalToolError(errorText: string | null | undefined): boolean {
    if (!errorText) return false;
    return /call \w+ again\b|request redirected to\b/i.test(errorText);
}

/**
 * Extra collapsed-row copy after Failed / Denied. Drops the status word when
 * that is the entire error so the row does not read "Failed · Failed", and
 * drops model-only retry copy so it never paints as a user-facing failure.
 */
export function toolRowFailureReason(errorSummary: string | null, statusLabel: string): string | null {
    if (!errorSummary || errorSummary === statusLabel) return null;
    if (isAgentInternalToolError(errorSummary)) return null;
    return errorSummary;
}
