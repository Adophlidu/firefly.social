import { t } from '@lingui/core/macro';

import type { ChatToolPart } from '#/chatToolTypes.js';

/**
 * Web counterpart of firefly_agent's `describeWalletApproval`.
 *
 * eve builds an approval prompt as `Approve tool call: <toolName>`. The
 * arguments live on `inputRequest.action`; the default client projection
 * drops `action`, so the card also falls back to the tool part itself.
 */

const SIGN_MESSAGE_TOOL = 'firefly_wallet_sign_message';
const SIGN_TYPED_DATA_TOOL = 'firefly_wallet_sign_typed_data';
const SIGN_TRANSACTION_TOOL = 'firefly_wallet_sign_transaction';
const SEND_TRANSACTION_TOOL = 'firefly_wallet_send_transaction';

const MONEY_MOVING_TYPES = [
    'permit',
    'permitsingle',
    'permitbatch',
    'permittransferfrom',
    'permitbatchtransferfrom',
    'permitwitnesstransferfrom',
    'safetx',
    'delegation',
];

const OPAQUE_HASH = /^0x[0-9a-fA-F]{64}$/;
const ERC20_TRANSFER = '0xa9059cbb';
const ERC20_APPROVE = '0x095ea7b3';
const UNLIMITED = (2n ** 256n - 1n).toString();

interface EvmChain {
    name: string;
    symbol: string;
    testnet?: true;
}

const EVM_CHAINS: Record<number, EvmChain> = {
    1: { name: 'Ethereum', symbol: 'ETH' },
    10: { name: 'Optimism', symbol: 'ETH' },
    56: { name: 'BNB Chain', symbol: 'BNB' },
    137: { name: 'Polygon', symbol: 'POL' },
    8453: { name: 'Base', symbol: 'ETH' },
    42161: { name: 'Arbitrum One', symbol: 'ETH' },
    43114: { name: 'Avalanche', symbol: 'AVAX' },
    59144: { name: 'Linea', symbol: 'ETH' },
    97: { name: 'BNB Chain Testnet', symbol: 'tBNB', testnet: true },
    84532: { name: 'Base Sepolia', symbol: 'ETH', testnet: true },
    421614: { name: 'Arbitrum Sepolia', symbol: 'ETH', testnet: true },
    11155111: { name: 'Sepolia', symbol: 'ETH', testnet: true },
    11155420: { name: 'Optimism Sepolia', symbol: 'ETH', testnet: true },
};

export interface ApprovalAction {
    toolName?: unknown;
    input?: unknown;
}

export type WalletApprovalKind =
    | 'sign-message'
    | 'typed-data'
    | 'native-send'
    | 'erc20-transfer'
    | 'erc20-approve'
    | 'deploy'
    | 'contract-call';

export interface WalletApprovalRow {
    label: string;
    value: string;
}

export interface WalletTokenInfo {
    address?: string;
    symbol: string;
    name?: string;
    /** Undefined until resolved; the amount is then shown in raw units. */
    decimals?: number;
    logoUrl?: string;
    named: boolean;
}

export interface WalletTokenRequest {
    chainId?: number;
    address: string;
}

export interface WalletRiskRequest {
    chainId?: number;
    address?: string;
    kind: WalletApprovalKind;
}

export interface WalletDecodedAmount {
    raw: string;
    unlimited?: boolean;
}

export interface WalletApprovalView {
    kind: WalletApprovalKind;
    headline: string;
    /** One-line collapsed-row phrase: the message, typed-data type, or tx action. */
    summary: string;
    warnings: string[];
    rows: WalletApprovalRow[];
    payload?: string;
    token?: WalletTokenInfo;
    amount?: { formatted: string; symbol: string; unlimited?: boolean };
    spender?: string;
    recipient?: string;
    bytecodeBytes?: number;
    chainId?: number;
    decodedAmount?: WalletDecodedAmount;
    needsToken?: boolean;
    needsRisk?: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function readAction(value: unknown): ApprovalAction | undefined {
    if (!value || typeof value !== 'object' || !('action' in value)) return undefined;
    const action = value.action;
    if (!action || typeof action !== 'object' || Array.isArray(action)) return undefined;
    return {
        toolName: 'toolName' in action ? action.toolName : undefined,
        input: 'input' in action ? action.input : undefined,
    };
}

/**
 * The wallet call being approved: `inputRequest.action` when the projection
 * kept it, otherwise the tool part's own name and input.
 */
export function resolveApprovalAction(part: ChatToolPart): ApprovalAction {
    const fromRequest = readAction(part.toolMetadata?.eve?.inputRequest);
    if (fromRequest && typeof fromRequest.toolName === 'string') return fromRequest;
    return { toolName: part.toolName, input: part.input };
}

function decodeHexMessage(raw: string): string {
    if (!/^0x[0-9a-fA-F]*$/.test(raw) || raw.length % 2 !== 0) return raw;

    try {
        const hex = raw.slice(2);
        const bytes = new Uint8Array(hex.length / 2);
        for (let i = 0; i < hex.length; i += 2) bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);

        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        return text.trim() ? text : raw;
    } catch {
        return raw;
    }
}

function hexToBigInt(value: string | undefined): bigint {
    if (!value) return 0n;

    try {
        return BigInt(value);
    } catch {
        return 0n;
    }
}

function formatUnits(raw: string, decimals: number): string {
    let value: bigint;
    try {
        value = BigInt(raw);
    } catch {
        return raw;
    }

    if (decimals <= 0) return value.toString();

    const base = 10n ** BigInt(decimals);
    const whole = value / base;
    const fraction = (value % base).toString().padStart(decimals, '0').replace(/0+$/, '');

    return fraction ? `${whole}.${fraction}` : whole.toString();
}

function shortAddress(address: string): string {
    return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

interface KnownToken {
    symbol: string;
    name: string;
    decimals: number;
}

const USDC: KnownToken = { symbol: 'USDC', name: 'USD Coin', decimals: 6 };
const USDT: KnownToken = { symbol: 'USDT', name: 'Tether USD', decimals: 6 };
const WETH: KnownToken = { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18 };

/**
 * Common ERC-20s keyed by `chainId:address`, so approval copy can show 1 USDC
 * instead of 1000000 units. The same symbol has different decimals per chain
 * (USDC is 18 on BNB Chain), so an address never matches across chains.
 */
const WELL_KNOWN_TOKENS: Record<string, KnownToken> = {
    '1:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': USDC,
    '1:0xdac17f958d2ee523a2206206994597c13d831ec7': USDT,
    '1:0x6b175474e89094c44da98b954eedeac495271d0f': { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18 },
    '1:0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2': WETH,
    '10:0x0b2c639c533813f4aa9d7837caf62653d097ff85': USDC,
    '10:0x94b008aa00579c1307b0ef2c499ad98a8ce58e58': USDT,
    '10:0x4200000000000000000000000000000000000006': WETH,
    '56:0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d': { ...USDC, decimals: 18 },
    '56:0x55d398326f99059ff775485246999027b3197955': { ...USDT, decimals: 18 },
    '137:0x3c499c542cef5e3811e1192ce70d8cc03d5c3359': USDC,
    '137:0xc2132d05d31c914a87c6611c10748aeb04b58e8f': USDT,
    '8453:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913': USDC,
    '8453:0x4200000000000000000000000000000000000006': WETH,
    '42161:0xaf88d065e77c8cc2239327c5edb3a432268e5831': USDC,
    '42161:0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9': USDT,
    '42161:0x82af49447d8a07e3bd95bd0d56f35241523fbab1': WETH,
    '43114:0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e': USDC,
    '59144:0x176211869ca2b568f2a7d4ee941e073a821ee1ff': USDC,
};

function stampTokenLogoUrl(chainId: number | undefined, address: string | undefined): string | undefined {
    if (typeof chainId !== 'number' || !address) return undefined;
    return `https://stamp.firefly.land/logo/${chainId}/${address}`;
}

/**
 * Token metadata from the built-in list only. Symbol, name, decimals and logo
 * in the tool input are written by the model and never trusted.
 */
function resolveToken(tokenAddress: string | undefined, chainId: number | undefined): WalletTokenInfo {
    const known =
        tokenAddress && chainId !== undefined
            ? WELL_KNOWN_TOKENS[`${chainId}:${tokenAddress.toLowerCase()}`]
            : undefined;
    return {
        address: tokenAddress,
        symbol: known?.symbol ?? t`tokens`,
        name: known?.name,
        decimals: known?.decimals,
        logoUrl: stampTokenLogoUrl(chainId, tokenAddress),
        named: Boolean(known),
    };
}

function rawUnitsWarning(): string {
    return t`The token's decimals are unknown, so the amount is shown in raw units (the smallest unit the contract counts). Do not read it as a whole-token amount.`;
}

function hexByteLength(data: string): number {
    const hex = data.startsWith('0x') || data.startsWith('0X') ? data.slice(2) : data;
    return Math.floor(hex.length / 2);
}

function isZeroAddress(value: string | undefined): boolean {
    return Boolean(value && /^0x0+$/i.test(value));
}

function isContractCreation(to: string | undefined, data: string): boolean {
    if (!data) return false;
    return !to || to === '0x' || isZeroAddress(to);
}

function tokenRowValue(token: WalletTokenInfo): string {
    return token.address ? shortAddress(token.address) : token.symbol;
}

function amountPhrase(token: WalletTokenInfo, formatted: string): string {
    return token.decimals === undefined ? t`${formatted} raw units` : formatted;
}

function formatApproveSummary(spender: string, token: WalletTokenInfo, amount: string, unlimited: boolean): string {
    const who = shortAddress(spender);
    if (unlimited) {
        return token.named
            ? t`Approve ${who} to spend UNLIMITED ${token.symbol}`
            : t`Approve ${who} to spend an UNLIMITED amount of the token at ${shortAddress(token.address ?? '')}`;
    }
    const formatted = amountPhrase(token, amount);
    return token.named && token.decimals !== undefined
        ? t`Approve ${who} to spend ${formatted} ${token.symbol}`
        : t`Approve ${who} to spend ${formatted} of the token at ${shortAddress(token.address ?? '')}`;
}

function formatTransferSummary(recipient: string, token: WalletTokenInfo, amount: string): string {
    const who = shortAddress(recipient);
    const formatted = amountPhrase(token, amount);
    return token.named && token.decimals !== undefined
        ? t`Transfer ${formatted} ${token.symbol} to ${who}`
        : t`Transfer ${formatted} of the token at ${shortAddress(token.address ?? '')} to ${who}`;
}

function amountDisplay(
    token: WalletTokenInfo,
    raw: string,
    unlimited?: boolean,
): {
    formatted: string;
    symbol: string;
    unlimited?: boolean;
} {
    if (unlimited) return { formatted: t`Unlimited`, symbol: token.symbol, unlimited: true };
    if (token.decimals === undefined) return { formatted: raw, symbol: t`raw units` };
    return { formatted: formatUnits(raw, token.decimals), symbol: token.symbol };
}

function firstLine(text: string): string {
    const trimmed = text.trim();
    const newline = trimmed.indexOf('\n');
    return newline === -1 ? trimmed : trimmed.slice(0, newline);
}

function classifyMessageRisk(message: string): string[] {
    if (!OPAQUE_HASH.test(message.trim())) return [];
    return [
        t`This is a bare 32-byte hash, not readable text. Nobody can tell what it authorizes — it may be a transaction or an allowance. Only sign it if you know exactly what produced it.`,
    ];
}

function classifyTypedDataRisk(typedData: Record<string, unknown>): string[] {
    const primaryType = typeof typedData.primaryType === 'string' ? typedData.primaryType : '';
    if (!MONEY_MOVING_TYPES.includes(primaryType.toLowerCase())) return [];
    return [
        t`"${primaryType}" is a spending authorization, not a plain message. Signing it lets the holder move your tokens without any further confirmation. Make sure you know which token, which spender, and how much.`,
    ];
}

interface TransactionLike {
    chain_id?: number;
    from?: string;
    to?: string;
    value?: string;
    data?: string;
    nonce?: number;
    gas_limit?: string;
    max_fee_per_gas?: string;
    gasPrice?: string;
}

interface ClassifiedTx {
    kind: Extract<WalletApprovalKind, 'native-send' | 'erc20-transfer' | 'erc20-approve' | 'deploy' | 'contract-call'>;
    action: string;
    chainName: string;
    symbol: string;
    nativeValue: bigint;
    testnet: boolean;
    warnings: string[];
    token?: WalletTokenInfo;
    amount?: { formatted: string; symbol: string; unlimited?: boolean };
    spender?: string;
    recipient?: string;
    bytecodeBytes?: number;
    decodedAmount?: WalletDecodedAmount;
    opaqueCalldata?: string;
}

function classifyTransaction(transaction: TransactionLike): ClassifiedTx {
    const warnings: string[] = [];
    const chain = transaction.chain_id === undefined ? undefined : EVM_CHAINS[transaction.chain_id];
    const chainName =
        chain?.name ?? (transaction.chain_id === undefined ? t`unknown` : t`chain ${transaction.chain_id}`);
    const symbol = chain?.symbol ?? t`native token`;
    const data = transaction.data && transaction.data !== '0x' ? transaction.data : '';
    const value = hexToBigInt(transaction.value);
    const base = {
        chainName,
        symbol,
        nativeValue: value,
        testnet: chain?.testnet === true,
    };

    if (isContractCreation(transaction.to, data)) {
        const bytecodeBytes = hexByteLength(data);
        warnings.push(t`This deploys a contract rather than calling one. Nothing here says what the contract does.`);
        return {
            ...base,
            kind: 'deploy',
            action: t`Deploy a new contract`,
            bytecodeBytes,
            warnings,
        };
    }

    if (data.startsWith(ERC20_TRANSFER) && data.length >= 138) {
        const recipient = `0x${data.slice(34, 74)}`;
        const amount = hexToBigInt(`0x${data.slice(74, 138)}`);
        const token = resolveToken(transaction.to, transaction.chain_id);
        const display = amountDisplay(token, amount.toString());
        if (token.decimals === undefined) warnings.push(rawUnitsWarning());
        return {
            ...base,
            kind: 'erc20-transfer',
            action: formatTransferSummary(recipient, token, display.formatted),
            token,
            amount: display,
            recipient,
            decodedAmount: { raw: amount.toString() },
            warnings,
        };
    }

    if (data.startsWith(ERC20_APPROVE) && data.length >= 138) {
        const spender = `0x${data.slice(34, 74)}`;
        const amount = hexToBigInt(`0x${data.slice(74, 138)}`);
        const unlimited = amount.toString() === UNLIMITED;
        const token = resolveToken(transaction.to, transaction.chain_id);
        const display = amountDisplay(token, amount.toString(), unlimited);
        warnings.push(
            unlimited
                ? t`This is an unlimited approval. ${shortAddress(spender)} can move this token out of the wallet at any time, with no further confirmation, until the approval is revoked.`
                : t`This grants ${shortAddress(spender)} the right to move this token out of the wallet without another confirmation. It stays in force until it is spent or revoked.`,
        );
        if (!unlimited && token.decimals === undefined) warnings.push(rawUnitsWarning());
        return {
            ...base,
            kind: 'erc20-approve',
            action: formatApproveSummary(spender, token, display.formatted, unlimited),
            token,
            amount: display,
            spender,
            decodedAmount: { raw: amount.toString(), unlimited },
            warnings,
        };
    }

    if (data) {
        warnings.push(
            t`The calldata is not a plain transfer or approval, so what this call does cannot be read off the transaction. Only send it if you know what produced it (${data.slice(0, 10)}…).`,
        );
        return {
            ...base,
            kind: 'contract-call',
            action:
                value > 0n
                    ? t`Call the contract at ${shortAddress(transaction.to ?? '')} with ${formatUnits(value.toString(), 18)} ${symbol}`
                    : t`Call the contract at ${shortAddress(transaction.to ?? '')}`,
            warnings,
            opaqueCalldata: data,
        };
    }

    return {
        ...base,
        kind: 'native-send',
        action:
            value > 0n
                ? t`Send ${formatUnits(value.toString(), 18)} ${symbol} to ${shortAddress(transaction.to ?? '')}`
                : t`Send a zero-value transaction to ${shortAddress(transaction.to ?? '')}`,
        warnings,
    };
}

function transactionRows(
    classified: ClassifiedTx,
    transaction: TransactionLike,
    gas: { formatted: string; symbol: string },
    chainValue: string,
): WalletApprovalRow[] {
    const rows: WalletApprovalRow[] = [];
    if (classified.amount) {
        rows.push({
            label: t`Amount`,
            value: `${classified.amount.formatted} ${classified.amount.symbol}`,
        });
    } else if (classified.nativeValue > 0n && classified.kind !== 'deploy') {
        rows.push({
            label: t`Value`,
            value: `${formatUnits(classified.nativeValue.toString(), 18)} ${classified.symbol}`,
        });
    }

    if (classified.token) {
        rows.push({
            label: t`Token`,
            value: tokenRowValue(classified.token),
        });
    }
    // Full addresses: a look-alike can match the first and last four characters.
    if (classified.spender) {
        rows.push({ label: t`Spender`, value: classified.spender });
    }
    if (classified.recipient) {
        rows.push({ label: t`Recipient`, value: classified.recipient });
    }
    if (classified.kind === 'deploy' && classified.bytecodeBytes !== undefined) {
        rows.push({ label: t`Bytecode`, value: t`${classified.bytecodeBytes} bytes` });
    }

    rows.push({ label: t`Chain`, value: chainValue });
    if (typeof transaction.from === 'string') rows.push({ label: t`From`, value: shortAddress(transaction.from) });
    if (
        classified.kind !== 'deploy' &&
        classified.kind !== 'erc20-approve' &&
        classified.kind !== 'erc20-transfer' &&
        typeof transaction.to === 'string' &&
        !isZeroAddress(transaction.to)
    ) {
        rows.push({ label: t`To`, value: shortAddress(transaction.to) });
    }
    if (typeof transaction.nonce === 'number') rows.push({ label: t`Nonce`, value: String(transaction.nonce) });
    rows.push({ label: t`Gas at most`, value: `${gas.formatted} ${gas.symbol}` });
    return rows;
}

/** The server takes at most this many allowances on one send. */
const MAX_BUNDLED_APPROVALS = 4;

interface BundledApprovals {
    rows: WalletApprovalRow[];
    warnings: string[];
    /** One phrase per allowance, for the headline row. */
    summaries: string[];
}

/**
 * Allowances that ride on a send (`input.approvals`).
 *
 * One card stands for the grant and the transaction that spends it: after the
 * person approves, the server grants what is short and then sends the main
 * transaction. So every entry is listed ahead of the transaction, with the full
 * spender and token addresses and the warning a stand-alone approve would get.
 * An entry that is malformed is still listed as given; the server will refuse
 * the call, but the card must never show less than what was asked for.
 */
function describeBundledApprovals(input: Record<string, unknown>, chainId: number | undefined): BundledApprovals {
    const result: BundledApprovals = { rows: [], warnings: [], summaries: [] };
    if (!Array.isArray(input.approvals)) return result;

    for (const entry of input.approvals.slice(0, MAX_BUNDLED_APPROVALS)) {
        const record = asRecord(entry);
        const tokenAddress = typeof record.token === 'string' ? record.token : '';
        const spender = typeof record.spender === 'string' ? record.spender : '';
        const raw = typeof record.amount === 'string' ? record.amount : '';
        const unlimited = raw === UNLIMITED;
        const token = resolveToken(tokenAddress, chainId);
        const display = amountDisplay(token, raw, unlimited);
        const summary = formatApproveSummary(spender, token, display.formatted, unlimited);

        result.summaries.push(summary);
        result.rows.push(
            { label: t`Approve first`, value: summary },
            { label: t`Allowance token`, value: tokenAddress },
            { label: t`Allowance spender`, value: spender },
        );
        result.warnings.push(
            unlimited
                ? t`This is an unlimited approval. ${shortAddress(spender)} can move this token out of the wallet at any time, with no further confirmation, until the approval is revoked.`
                : t`This grants ${shortAddress(spender)} the right to move this token out of the wallet without another confirmation. It stays in force until it is spent or revoked.`,
        );
        if (!unlimited && token.decimals === undefined) result.warnings.push(rawUnitsWarning());
    }

    if (result.rows.length > 0) {
        result.warnings.unshift(
            t`Approving this card also approves the token allowance listed first. It is sent as its own transaction, with its own gas, before this one — unless the allowance is already in place.`,
        );
    }
    result.warnings = [...new Set(result.warnings)];
    return result;
}

/**
 * Re-apply ERC-20 metadata after an async lookup. Decimals, symbol, and
 * name change the amount line and the collapsed-row summary.
 */
export function applyWalletToken(view: WalletApprovalView, token: WalletTokenInfo): WalletApprovalView {
    const nextToken = {
        ...token,
        address: token.address || view.token?.address,
        named: token.named || Boolean(token.symbol),
        logoUrl:
            token.logoUrl ||
            view.token?.logoUrl ||
            stampTokenLogoUrl(view.chainId, token.address || view.token?.address),
    };
    const decoded = view.decodedAmount;
    const amount = decoded ? amountDisplay(nextToken, decoded.raw, decoded.unlimited) : view.amount;
    let summary = view.summary;
    if (view.kind === 'erc20-approve' && view.spender && amount) {
        summary = formatApproveSummary(view.spender, nextToken, amount.formatted, Boolean(amount.unlimited));
    } else if (view.kind === 'erc20-transfer' && view.recipient && amount) {
        summary = formatTransferSummary(view.recipient, nextToken, amount.formatted);
    }

    const rows = view.rows.map((row) => {
        if (row.label === 'Amount' && amount) {
            return { ...row, value: `${amount.formatted} ${amount.symbol}` };
        }
        if (row.label === 'Token') {
            return { ...row, value: tokenRowValue(nextToken) };
        }
        return row;
    });

    const stale = nextToken.decimals === undefined ? undefined : rawUnitsWarning();
    return {
        ...view,
        token: nextToken,
        amount,
        summary,
        rows,
        warnings: stale ? view.warnings.filter((warning) => warning !== stale) : view.warnings,
        needsToken: false,
    };
}

export function applyWalletRisk(view: WalletApprovalView, warnings: string[]): WalletApprovalView {
    const extra = warnings.filter((warning) => !view.warnings.includes(warning));
    return {
        ...view,
        warnings: extra.length ? [...view.warnings, ...extra] : view.warnings,
        needsRisk: false,
    };
}

function maxGasCost(input: TransactionLike): { formatted: string; symbol: string } {
    const gas = hexToBigInt(String(input.gas_limit));
    const price = hexToBigInt(input.max_fee_per_gas ?? input.gasPrice);
    const wei = (gas * price).toString();
    return {
        formatted: formatUnits(wei, 18),
        symbol: (input.chain_id === undefined ? undefined : EVM_CHAINS[input.chain_id]?.symbol) ?? t`native token`,
    };
}

function prettyJson(value: unknown): string {
    try {
        return JSON.stringify(value ?? {}, null, 4);
    } catch {
        return String(value);
    }
}

/**
 * Structured payload for a wallet-signature approval, or null when this is
 * not a Firefly wallet signing call.
 */
export function describeWalletApproval(action: ApprovalAction | undefined): WalletApprovalView | null {
    if (!action || typeof action.toolName !== 'string') return null;
    const input = asRecord(action.input);

    if (action.toolName === SIGN_MESSAGE_TOOL) {
        const message = typeof input.message === 'string' ? input.message : '';
        const chain = input.chain === 'solana' ? 'Solana' : 'EVM';
        const payload = decodeHexMessage(message);
        return {
            kind: 'sign-message',
            headline: t`Sign this message with your Firefly ${chain} wallet?`,
            summary: firstLine(payload) || chain,
            warnings: classifyMessageRisk(message),
            rows: [{ label: t`Wallet`, value: chain }],
            payload,
        };
    }

    if (action.toolName === SIGN_TYPED_DATA_TOOL) {
        const typedData = asRecord(input.typed_data);
        const domain = asRecord(typedData.domain);
        const primaryType = typeof typedData.primaryType === 'string' ? typedData.primaryType : t`unknown`;
        const rows: WalletApprovalRow[] = [{ label: t`Type`, value: primaryType }];
        if (typeof domain.name === 'string') rows.push({ label: t`Domain`, value: domain.name });
        if (typeof domain.chainId === 'string' || typeof domain.chainId === 'number') {
            rows.push({ label: t`Chain ID`, value: String(domain.chainId) });
        }
        if (typeof domain.verifyingContract === 'string') {
            rows.push({ label: t`Contract`, value: shortAddress(domain.verifyingContract) });
        }
        const domainName = typeof domain.name === 'string' ? domain.name : undefined;
        return {
            kind: 'typed-data',
            headline: t`Sign this structured data with your Firefly wallet?`,
            summary: domainName ? `${primaryType} · ${domainName}` : primaryType,
            warnings: classifyTypedDataRisk(typedData),
            rows,
            payload: prettyJson(typedData.message ?? {}),
        };
    }

    if (action.toolName === SIGN_TRANSACTION_TOOL || action.toolName === SEND_TRANSACTION_TOOL) {
        const sending = action.toolName === SEND_TRANSACTION_TOOL;
        const transaction: TransactionLike = {
            ...(typeof input.chain_id === 'number' ? { chain_id: input.chain_id } : {}),
            ...(typeof input.from === 'string' ? { from: input.from } : {}),
            ...(typeof input.to === 'string' ? { to: input.to } : {}),
            ...(typeof input.value === 'string' ? { value: input.value } : {}),
            ...(typeof input.data === 'string' ? { data: input.data } : {}),
            ...(typeof input.nonce === 'number' ? { nonce: input.nonce } : {}),
            ...(typeof input.gas_limit === 'string' ? { gas_limit: input.gas_limit } : {}),
            ...(typeof input.max_fee_per_gas === 'string' ? { max_fee_per_gas: input.max_fee_per_gas } : {}),
            ...(typeof input.gasPrice === 'string' ? { gasPrice: input.gasPrice } : {}),
        };
        const classified = classifyTransaction(transaction);
        const gas = maxGasCost(transaction);
        const chainValue = classified.testnet
            ? t`${classified.chainName} (testnet — no real value)`
            : classified.chainName;
        const needsToken =
            (classified.kind === 'erc20-approve' || classified.kind === 'erc20-transfer') &&
            Boolean(classified.token?.address) &&
            classified.token?.decimals === undefined;
        const needsRisk = classified.kind === 'erc20-approve' || classified.kind === 'deploy';
        // Only a send carries allowances; a signature broadcasts nothing.
        const bundled = sending
            ? describeBundledApprovals(input, transaction.chain_id)
            : { rows: [], warnings: [], summaries: [] };
        const bundles = bundled.rows.length > 0;
        const sendHeadline = bundles
            ? t`Approve the token allowance and send this transaction from your Firefly wallet on ${classified.chainName}?`
            : t`Send this transaction from your Firefly wallet on ${classified.chainName}?`;

        return {
            kind: classified.kind,
            headline: sending
                ? sendHeadline
                : t`Sign this transaction on ${classified.chainName}? It is not broadcast now, but anyone holding the signature can broadcast it later.`,
            summary: bundles ? [...bundled.summaries, classified.action].join(' → ') : classified.action,
            warnings: [
                ...bundled.warnings,
                ...classified.warnings.filter((warning) => !bundled.warnings.includes(warning)),
            ],
            rows: [...bundled.rows, ...transactionRows(classified, transaction, gas, chainValue)],
            payload: classified.opaqueCalldata,
            token: classified.token,
            amount: classified.amount,
            spender: classified.spender,
            recipient: classified.recipient,
            bytecodeBytes: classified.bytecodeBytes,
            chainId: transaction.chain_id,
            decodedAmount: classified.decodedAmount,
            needsToken,
            needsRisk,
        };
    }

    return null;
}

export function describeWalletApprovalFromPart(part: ChatToolPart): WalletApprovalView | null {
    return describeWalletApproval(resolveApprovalAction(part));
}
