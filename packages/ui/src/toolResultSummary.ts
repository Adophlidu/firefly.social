import { plural, t } from '@lingui/core/macro';

import { parseBashResult } from '#/parseBashResult.js';
import { canonicalToolName, SKILL_TOOL_NAME } from '#/skillTool.js';

/**
 * One-line detail for the tool-call row, derived from each tool's input/output
 * schema rather than a JSON dump. Unknown tools fall back to a few well-known
 * field names (query, url, path, …) and never stringify the payload.
 */

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
}

function asNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseJsonValue(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;

    try {
        return JSON.parse(trimmed);
    } catch {
        return value;
    }
}

function unwrap(value: unknown): unknown {
    return parseJsonValue(value);
}

function recordOf(value: unknown): Record<string, unknown> | null {
    return asRecord(unwrap(value));
}

function firstLine(text: string): string {
    const nl = text.indexOf('\n');
    return (nl === -1 ? text : text.slice(0, nl)).trim();
}

function fileName(path: string): string {
    const trimmed = path.replace(/[/\\]+$/, '');
    const slash = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
    return slash === -1 ? trimmed : trimmed.slice(slash + 1);
}

function readPath(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    return asString(record.filePath) ?? asString(record.path) ?? asString(record.file_path);
}

function hostFromUrl(url: string): string {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

function previewUrlLabel(url: string): string | null {
    if (!/^https?:\/\//.test(url)) return null;

    try {
        const parsed = new URL(url);
        const path = parsed.pathname.replace(/\/+$/, '');
        return path ? `${parsed.hostname}${path}` : parsed.hostname;
    } catch {
        return url;
    }
}

function readPreviewUrl(value: unknown): string | null {
    const direct = asString(unwrap(value));
    if (direct && /^https?:\/\//.test(direct)) return direct;
    return pickString(recordOf(value), ['url', 'previewUrl', 'preview_url']);
}

function coercePort(value: unknown): number | null {
    if (typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 65_535) return value;
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const port = Number(trimmed);
    return port > 0 && port <= 65_535 ? port : null;
}

function readPorts(record: Record<string, unknown> | null): number[] {
    if (!record) return [];
    const single = coercePort(record.port);
    if (single !== null) return [single];
    if (!Array.isArray(record.ports)) return [];

    const ports: number[] = [];
    for (const item of record.ports) {
        const port = coercePort(item);
        if (port !== null) ports.push(port);
    }

    return ports;
}

function countOf(value: unknown, keys: readonly string[]): number | null {
    if (Array.isArray(value)) return value.length;
    const record = recordOf(value);
    if (!record) return null;

    for (const key of keys) {
        const field = record[key];
        if (Array.isArray(field)) return field.length;
        const nested = asNumber(field);
        if (nested !== null) return nested;
    }

    return null;
}

function pickString(record: Record<string, unknown> | null, keys: readonly string[]): string | null {
    if (!record) return null;

    for (const key of keys) {
        const value = asString(record[key]);
        if (value) return firstLine(value);
    }

    return null;
}

const IDENTITY_KEYS = [
    'query',
    'q',
    'url',
    'path',
    'filePath',
    'name',
    'command',
    'pattern',
    'address',
    'symbol',
    'handle',
    'title',
    'instId',
    'inst_id',
    'txHash',
    'txhash',
    'hash',
] as const;

const LIST_KEYS = ['list', 'results', 'items', 'data', 'wallets', 'transactions', 'matches'] as const;

const IDENTITY_PLATFORM_KEYS = [
    'twitter',
    'farcaster',
    'lens',
    'ens',
    'eth',
    'bsky',
    'account',
    'solana',
    'base.eth',
    'sns',
    'skr',
] as const;

const IDENTITY_NAME_PREVIEW = 3;
const WALLET_NAME_PREVIEW = 2;

function compactLabel(value: string): string {
    const trimmed = firstLine(value);
    if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) return `${trimmed.slice(0, 6)}…${trimmed.slice(-4)}`;
    if (/^0x[a-fA-F0-9]{64}$/.test(trimmed)) return `${trimmed.slice(0, 8)}…${trimmed.slice(-4)}`;
    if (trimmed.length > 32) return `${trimmed.slice(0, 29)}…`;
    return trimmed;
}

function profileLabel(profile: Record<string, unknown> | null): string | null {
    const raw =
        pickString(profile, ['name', 'handle', 'displayName', 'display_name', 'username']) ??
        asString(profile?.platform_id);
    return raw ? compactLabel(raw) : null;
}

function identityItemLabel(item: unknown): string | null {
    const record = asRecord(item);
    if (!record) return null;

    const direct = profileLabel(record);
    if (direct) return direct;

    let hit: Record<string, unknown> | null = null;
    let first: Record<string, unknown> | null = null;
    for (const key of IDENTITY_PLATFORM_KEYS) {
        const entries = record[key];
        if (!Array.isArray(entries)) continue;

        for (const entry of entries) {
            const profile = asRecord(entry);
            if (!profile) continue;

            if (!first) first = profile;
            if (profile.hit === true) {
                hit = profile;
                break;
            }
        }

        if (hit) break;
    }

    return profileLabel(hit ?? first);
}

function listItems(value: unknown): unknown[] {
    const unwrapped = unwrap(value);
    if (Array.isArray(unwrapped)) return unwrapped;

    const record = recordOf(unwrapped);
    if (!record) return [];

    for (const key of ['list', ...LIST_KEYS]) {
        const field = record[key];
        if (Array.isArray(field)) return field;
    }

    return [];
}

function previewIdentityNames(output: unknown): { names: string[]; total: number } {
    const items = listItems(output);
    const names: string[] = [];
    const seen = new Set<string>();
    for (const item of items) {
        const label = identityItemLabel(item);
        if (!label || seen.has(label)) continue;

        seen.add(label);
        if (names.length < IDENTITY_NAME_PREVIEW) names.push(label);
    }

    return { names, total: items.length };
}

function formatNameList(names: readonly string[]): string {
    return names.join(', ');
}

function compactWalletAddress(value: string): string {
    const trimmed = firstLine(value);
    if (trimmed.length <= 12) return trimmed;
    return `${trimmed.slice(0, 6)}…${trimmed.slice(-4)}`;
}

function walletItemLabel(item: unknown): string | null {
    const address = asString(item) ?? pickString(asRecord(item), ['address']);
    return address ? compactWalletAddress(address) : null;
}

function previewWalletLabels(output: unknown): { names: string[]; total: number } {
    const items = listItems(output);
    const names: string[] = [];
    const seen = new Set<string>();
    for (const item of items) {
        const label = walletItemLabel(item);
        if (!label || seen.has(label)) continue;

        seen.add(label);
        if (names.length < WALLET_NAME_PREVIEW) names.push(label);
    }

    return { names, total: items.length };
}

function summarizeBash(input: unknown, _output: unknown): string | null {
    return parseBashResult(input, undefined)?.command ?? null;
}

function summarizeReadFile(input: unknown, output: unknown): string | null {
    const out = recordOf(output);
    const path = readPath(out) ?? readPath(recordOf(input));
    return path ? fileName(path) : null;
}

function summarizeWriteFile(input: unknown, output: unknown): string | null {
    const out = recordOf(output);
    const path = readPath(out) ?? readPath(recordOf(input));
    if (!path) return null;
    const name = fileName(path);
    if (out?.existed === false) return t`Created ${name}`;
    if (out?.existed === true) return t`Updated ${name}`;
    return name;
}

function summarizeGrep(input: unknown, output: unknown): string | null {
    const pattern = pickString(recordOf(input), ['pattern']);
    const matchCount = asNumber(recordOf(output)?.matchCount);
    if (pattern && matchCount !== null) {
        return plural(matchCount, {
            one: `# match for ${pattern}`,
            other: `# matches for ${pattern}`,
        });
    }
    return pattern ?? (matchCount !== null ? String(matchCount) : null);
}

function summarizeGlob(input: unknown, output: unknown): string | null {
    const pattern = pickString(recordOf(input), ['pattern']);
    const count = asNumber(recordOf(output)?.count);
    if (pattern && count !== null) {
        return plural(count, {
            one: `# file for ${pattern}`,
            other: `# files for ${pattern}`,
        });
    }
    return pattern ?? (count !== null ? String(count) : null);
}

function summarizeWebFetch(input: unknown, output: unknown): string | null {
    const url = pickString(recordOf(output), ['url']) ?? pickString(recordOf(input), ['url']);
    return url ? hostFromUrl(url) : null;
}

function summarizeWebSearch(input: unknown, output: unknown): string | null {
    const query = pickString(recordOf(input), ['query', 'q', 'search_term']);
    const results = countOf(output, LIST_KEYS);
    if (query && results !== null) {
        return plural(results, {
            one: `# result for ${query}`,
            other: `# results for ${query}`,
        });
    }
    return query;
}

function summarizeTodo(_input: unknown, output: unknown): string | null {
    const counts = recordOf(recordOf(output)?.counts);
    const total = asNumber(counts?.total);
    const completed = asNumber(counts?.completed);
    if (total !== null && completed !== null) {
        if (total === 0) return t`Empty list`;
        return t`${completed} of ${total} done`;
    }
    return null;
}

function summarizeLoadSkill(input: unknown, _output: unknown): string | null {
    return pickString(recordOf(input), ['name', 'skill', 'id']);
}

function summarizeSkillInstall(input: unknown, output: unknown): string | null {
    return pickString(recordOf(recordOf(output)?.skill), ['name']) ?? pickString(recordOf(input), ['source']);
}

function summarizeSkillByName(input: unknown, _output: unknown): string | null {
    return pickString(recordOf(input), ['name', 'skill']);
}

function summarizeSandboxPreview(input: unknown, output: unknown): string | null {
    const url = readPreviewUrl(output) ?? readPreviewUrl(input);
    const urlLabel = url ? previewUrlLabel(url) : null;
    if (urlLabel) return urlLabel;

    const path = pickString(recordOf(output), ['path']) ?? pickString(recordOf(input), ['path']);
    const ports = readPorts(recordOf(output));
    const previewPorts = ports.length > 0 ? ports : readPorts(recordOf(input));
    const [port, ...extraPorts] = previewPorts;
    if (port !== undefined && extraPorts.length === 0) {
        return path ? t`Port ${port} · ${path}` : t`Port ${port}`;
    }
    if (previewPorts.length > 1) {
        const list = previewPorts.join(', ');
        return path ? t`Ports ${list} · ${path}` : t`Ports ${list}`;
    }
    if (path) return path;
    if (output !== undefined && output !== null) return t`Live site`;
    return null;
}

function summarizeSearchIdentity(input: unknown, output: unknown): string | null {
    const { names, total } = previewIdentityNames(output);
    if (names.length > 0) {
        const head = formatNameList(names);
        if (total > names.length) return t`${head} among ${total} identities`;
        return head;
    }

    const n = countOf(output, ['list', ...LIST_KEYS]);
    if (n !== null) {
        return plural(n, { one: '# identity', other: '# identities' });
    }
    return pickString(recordOf(input), ['keyword', 'query', 'q']);
}

function summarizeWalletList(_input: unknown, output: unknown): string | null {
    const { names, total } = previewWalletLabels(output);
    if (names.length > 0) {
        const head = formatNameList(names);
        if (total > names.length) return t`${head} among ${total} wallets`;
        return head;
    }

    const n = countOf(output, ['wallets', ...LIST_KEYS]);
    if (n === null) return null;
    return plural(n, { one: '# wallet', other: '# wallets' });
}

function summarizeWalletTransactions(_input: unknown, output: unknown): string | null {
    const n = countOf(output, ['transactions', ...LIST_KEYS]);
    if (n === null) return null;
    return plural(n, { one: '# transaction', other: '# transactions' });
}

function summarizeSocial(toolName: string, input: unknown, output: unknown): string | null {
    const n = countOf(output, ['casts', 'posts', 'followers', ...LIST_KEYS]);
    const label =
        pickString(recordOf(input), [
            'keyword',
            'fidHandle',
            'channelHandle',
            'handle',
            'username',
            'fid',
            'query',
            'q',
            'url',
            'address',
        ]) ?? pickString(recordOf(output), ['handle', 'username', 'name', 'title']);

    if (toolName.includes('_cast')) {
        if (label && n !== null) {
            return plural(n, { one: `# cast for ${label}`, other: `# casts for ${label}` });
        }
        if (n !== null) return plural(n, { one: '# cast', other: '# casts' });
        return label;
    }

    if (toolName.includes('_post')) {
        if (label && n !== null) {
            return plural(n, { one: `# post for ${label}`, other: `# posts for ${label}` });
        }
        if (n !== null) return plural(n, { one: '# post', other: '# posts' });
        return label;
    }

    if (label && n !== null) {
        return plural(n, {
            one: `# result for ${label}`,
            other: `# results for ${label}`,
        });
    }
    if (n !== null) return plural(n, { one: '# result', other: '# results' });
    return label;
}

const ETHERSCAN_EXPLORERS: Record<string, string> = {
    '1': 'etherscan.io',
    '10': 'optimistic.etherscan.io',
    '56': 'bscscan.com',
    '137': 'polygonscan.com',
    '8453': 'basescan.org',
    '42161': 'arbiscan.io',
    '59144': 'lineascan.build',
    '11155111': 'sepolia.etherscan.io',
};

/** Address-page tabs that match firefly_agent operation / Etherscan action names. */
const ETHERSCAN_ADDRESS_TABS: Record<string, string> = {
    account_txlist_internal: 'internaltx',
    txlistinternal: 'internaltx',
    account_token_tx: 'tokentx',
    tokentx: 'tokentx',
    account_token_nft_tx: 'nfttransfers',
    tokennfttx: 'nfttransfers',
    account_token_1155_tx: 'tokenerc1155',
    token1155tx: 'tokenerc1155',
    contract_abi: 'code',
    getabi: 'code',
    contract_source_code: 'code',
    getsourcecode: 'code',
    logs_get_logs: 'events',
    getLogs: 'events',
};

const ETHERSCAN_TOKEN_PAGES = new Set(['token_supply', 'tokensupply', 'account_token_balance', 'tokenbalance']);
const ETHERSCAN_BLOCK_PAGES = new Set([
    'block_countdown',
    'block_txns_count',
    'getblockcountdown',
    'getblocktxnscount',
    'eth_getBlockByNumber',
    'proxy_get_block_by_number',
]);

function stringParams(record: Record<string, unknown> | null): Record<string, string> {
    if (!record) return {};

    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(record)) {
        if (
            key === 'params' ||
            key === 'operation' ||
            key === 'module' ||
            key === 'action' ||
            key === 'chainid' ||
            key === 'apikey'
        ) {
            continue;
        }

        const text = asString(value);
        if (text) params[key] = text;
    }

    return { ...params, ...stringParams(recordOf(record.params)) };
}

function etherscanAction(record: Record<string, unknown> | null): string | null {
    const nested = recordOf(record?.params);
    return pickString(record, ['operation', 'action', 'method']) ?? pickString(nested, ['action', 'method']);
}

function etherscanExplorerHost(chainid: string | null): { host: string; chainQuery: string | null } {
    const id = chainid && chainid !== '' ? chainid : '1';
    const host = ETHERSCAN_EXPLORERS[id];
    if (host) return { host, chainQuery: null };

    return { host: 'etherscan.io', chainQuery: id };
}

function etherscanExplorerPath(action: string | null, params: Record<string, string>): string | null {
    const txhash = params.txhash ?? params.txHash;
    if (txhash) return `/tx/${txhash}`;

    if (action === 'gas_oracle' || action === 'gasoracle') return '/gastracker';

    if (action === 'proxy_block_number' || action === 'eth_blockNumber') return '/blocks';

    const token = params.contractaddress;
    if (token && action && ETHERSCAN_TOKEN_PAGES.has(action)) return `/token/${token}`;

    const block = params.blockno ?? params.block;
    if (block && (action?.startsWith('block_') || (action !== null && ETHERSCAN_BLOCK_PAGES.has(action)))) {
        return `/block/${block}`;
    }

    const address = params.address ?? token;
    if (address) {
        const tab = action ? (ETHERSCAN_ADDRESS_TABS[action] ?? null) : null;
        return tab ? `/address/${address}#${tab}` : `/address/${address}`;
    }

    if (block) return `/block/${block}`;

    return null;
}

function displayExplorerUrl(href: string): string {
    try {
        const url = new URL(href);
        const path = url.pathname
            .split('/')
            .map((segment) => (segment ? compactLabel(segment) : segment))
            .join('/');
        const chainid = url.searchParams.get('chainid');
        const query = chainid && chainid !== '1' ? `?chainid=${chainid}` : '';
        return `${url.host}${path}${url.hash}${query}`;
    } catch {
        return href;
    }
}

/** Public explorer page for an `etherscan_request` call, or null if none can be built. */
export function etherscanExplorerHref(input: unknown): string | null {
    const record = recordOf(input);
    if (!record) return null;

    const { host, chainQuery } = etherscanExplorerHost(pickString(record, ['chainid', 'chainId']));
    const path = etherscanExplorerPath(etherscanAction(record), stringParams(record));
    if (!path) return null;

    const hashIndex = path.indexOf('#');
    const pathname = hashIndex === -1 ? path : path.slice(0, hashIndex);
    const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
    const query = chainQuery ? `?chainid=${chainQuery}` : '';
    return `https://${host}${pathname}${query}${hash}`;
}

export function toolResultHref(toolName: string, input: unknown): string | null {
    if (toolName === 'etherscan_request') return etherscanExplorerHref(input);
    if (toolName === 'defillama_request') return defillamaHref(input);
    return null;
}

function summarizeEtherscan(input: unknown, output: unknown): string | null {
    const href = etherscanExplorerHref(input);
    if (href) return displayExplorerUrl(href);

    return summarizeGeneric(input, output);
}

function summarizeOkx(input: unknown, output: unknown): string | null {
    const record = recordOf(input);
    const operation = pickString(record, ['operation']);
    if (operation) return operation;
    return (
        pickString(record, ['instId', 'inst_id', 'symbol', 'pair', 'query']) ??
        pickString(recordOf(output), ['instId', 'inst_id', 'symbol']) ??
        summarizeGeneric(input, output)
    );
}

/** Params that name what a market_data operation read, e.g. the chart or the ETF ticker. */
const MARKET_DATA_DETAIL_KEYS = ['chart', 'ticker', 'symbol', 'event', 'code'] as const;

function summarizeMarketData(input: unknown, output: unknown): string | null {
    const record = recordOf(input);
    const operation = pickString(record, ['operation']);
    if (!operation) return summarizeGeneric(input, output);
    const detail = pickString(recordOf(record?.params), MARKET_DATA_DETAIL_KEYS);
    return detail ? `${operation} · ${compactLabel(detail)}` : operation;
}

/** Params that name the DefiLlama query for the collapsed row. */
const DEFILLAMA_DETAIL_KEYS = [
    'protocol',
    'stablecoin',
    'pool',
    'coins',
    'chain',
    'symbol',
    'project',
    'category',
    'search',
    'data_type',
] as const;

const DEFILLAMA_PROTOCOL_PAGES = new Set([
    'protocol',
    'protocol_history',
    'protocol_dex_volume',
    'protocol_fees',
    'protocol_options_volume',
]);

function defillamaSlug(value: string): string {
    return value.trim().toLowerCase().replace(/\s+/g, '-');
}

function defillamaDetail(params: Record<string, string>): string | null {
    for (const key of DEFILLAMA_DETAIL_KEYS) {
        const value = params[key];
        if (!value) continue;

        if (key === 'coins') {
            const coins = value
                .split(',')
                .map((coin) => coin.trim())
                .filter((coin) => coin.length > 0);
            const first = coins[0];
            if (!first) continue;
            if (coins.length === 1) return compactLabel(first);
            return `${compactLabel(first)} +${coins.length - 1}`;
        }

        return compactLabel(value);
    }

    return null;
}

/** Public DefiLlama page for a `defillama_request` call, or null if none can be built. */
export function defillamaHref(input: unknown): string | null {
    const record = recordOf(input);
    if (!record) return null;

    const operation = pickString(record, ['operation']);
    const params = stringParams(record);

    const protocol = params.protocol;
    if (protocol && operation && DEFILLAMA_PROTOCOL_PAGES.has(operation)) {
        return `https://defillama.com/protocol/${encodeURIComponent(defillamaSlug(protocol))}`;
    }

    const stablecoin = params.stablecoin;
    if (stablecoin && operation === 'stablecoin') {
        return `https://defillama.com/stablecoin/${encodeURIComponent(defillamaSlug(stablecoin))}`;
    }

    // Only the dedicated chain-history call maps cleanly to a chain page. Filtered
    // list ops (protocols, yields, …) keep operation · chain as the summary.
    const chain = params.chain;
    if (chain && operation === 'chain_tvl_history') {
        return `https://defillama.com/chain/${encodeURIComponent(chain.trim())}`;
    }

    return null;
}

function summarizeDefillama(input: unknown, output: unknown): string | null {
    const href = defillamaHref(input);
    if (href) return displayExplorerUrl(href);

    const record = recordOf(input);
    const operation = pickString(record, ['operation']);
    const detail = defillamaDetail(stringParams(record));
    if (operation && detail) return `${operation} · ${detail}`;
    if (operation) return operation;
    if (detail) return detail;
    return summarizeGeneric(input, output);
}

function summarizeGeneric(input: unknown, output: unknown): string | null {
    const out = unwrap(output);
    if (typeof out === 'string') {
        const trimmed = out.trim();
        if (trimmed !== '' && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
            return firstLine(trimmed);
        }
    }

    const n = countOf(out, LIST_KEYS);
    const label = pickString(recordOf(out), IDENTITY_KEYS) ?? pickString(recordOf(input), IDENTITY_KEYS);
    if (label && n !== null) {
        return plural(n, {
            one: `# result for ${label}`,
            other: `# results for ${label}`,
        });
    }
    if (n !== null) {
        return plural(n, { one: '# result', other: '# results' });
    }
    return label;
}

const SUMMARIZERS: Record<string, (input: unknown, output: unknown) => string | null> = {
    bash: summarizeBash,
    read_file: summarizeReadFile,
    write_file: summarizeWriteFile,
    grep: summarizeGrep,
    glob: summarizeGlob,
    web_fetch: summarizeWebFetch,
    web_search: summarizeWebSearch,
    todo: summarizeTodo,
    [SKILL_TOOL_NAME]: summarizeLoadSkill,
    skill_install: summarizeSkillInstall,
    skill_files: summarizeSkillByName,
    skills__create: summarizeSkillByName,
    skills__publish: summarizeSkillByName,
    skills__remove: summarizeSkillByName,
    skills__set_mode: summarizeSkillByName,
    skills__read: summarizeSkillByName,
    sandbox_preview: summarizeSandboxPreview,
    search_identity: summarizeSearchIdentity,
    etherscan_request: summarizeEtherscan,
    defillama_request: summarizeDefillama,
    market_data: summarizeMarketData,
    firefly_wallet_list: summarizeWalletList,
    firefly_wallet_transactions: summarizeWalletTransactions,
};

export function summarizeToolResult(toolName: string, input: unknown, output: unknown): string | null {
    const specific = SUMMARIZERS[canonicalToolName(toolName)];
    if (specific) return specific(input, output);
    if (toolName.startsWith('farcaster_') || toolName.startsWith('lens_') || toolName.startsWith('twitter_')) {
        return summarizeSocial(toolName, input, output);
    }
    if (toolName.startsWith('okx_')) return summarizeOkx(input, output);
    return summarizeGeneric(input, output);
}
