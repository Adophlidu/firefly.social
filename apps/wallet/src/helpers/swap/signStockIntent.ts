export interface StockIntentSignData {
    domain: Record<string, unknown>;
    types: Record<string, unknown>;
    primaryType: string;
    message: Record<string, unknown>;
}

export interface StockIntentContext {
    chainId: number;
    walletAddress: string;
    receiverAddress: string;
    fromTokenAddress: string;
    toTokenAddress: string;
    fromTokenAmount: string;
    quotedToTokenAmount: string;
    minimumToTokenAmount: string;
    nowSeconds?: number;
}

export type StockIntentSignDataInput = string | StockIntentSignData | Record<string, unknown>;

interface SignStockIntentParams {
    walletAddress: string;
    signData: StockIntentSignDataInput;
    request: (args: {
        method: 'eth_signTypedData_v4';
        params: [string, string];
        walletAddress: string;
    }) => Promise<unknown>;
}

const OKX_INTENT_DOMAIN_NAME = 'OKX Intent Swap';
const OKX_INTENT_DOMAIN_VERSION = 'v1.0.0';
const OKX_INTENT_VERIFYING_CONTRACT = '0x25ed72c3f671b626810a6db597dcfd50f215a423';
const MINIMUM_SIGNING_WINDOW_SECONDS = 30n;
const MAXIMUM_INTENT_TTL_SECONDS = 300n;
const COMMISSION_PERCENT_SCALE = 100_000_000;
// OKX builds commissionInfos from the referrer the Firefly backend passes on the quote request,
// then appends entries of its own. Only the Firefly entry and the total fee are ours to verify:
// the flag and any OKX-added entries change without notice and must not block the swap.
const FIREFLY_REFERRER_WALLET_ADDRESS = '0xd062f5fa55ce562ef27f2ef946da26ef9ea2caaa';
// 0.10 in COMMISSION_PERCENT_SCALE units, twice the fee configured at the time of writing.
const MAXIMUM_TOTAL_COMMISSION_PERCENT = 10_000_000n;

const EIP_712_DOMAIN_FIELDS = [
    { name: 'name', type: 'string' },
    { name: 'version', type: 'string' },
    { name: 'chainId', type: 'uint256' },
    { name: 'verifyingContract', type: 'address' },
] as const;
const ORDER_FIELDS = [
    { name: 'fromTokenAddress', type: 'address' },
    { name: 'toTokenAddress', type: 'address' },
    { name: 'owner', type: 'address' },
    { name: 'receiver', type: 'address' },
    { name: 'fromTokenAmount', type: 'uint256' },
    { name: 'toTokenAmount', type: 'uint256' },
    { name: 'validTo', type: 'uint32' },
    { name: 'appData', type: 'bytes32' },
    { name: 'swapMode', type: 'bytes32' },
    { name: 'partiallyFillable', type: 'bool' },
    { name: 'commissionInfos', type: 'CommissionInfo[]' },
] as const;
const COMMISSION_INFO_FIELDS = [
    { name: 'feePercent', type: 'uint256' },
    { name: 'referrerWalletAddress', type: 'address' },
    { name: 'flag', type: 'uint256' },
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeAddress(value: unknown, field: string): string {
    if (typeof value !== 'string' || !/^0x[\da-f]{40}$/i.test(value)) {
        throw new Error(`Invalid stock intent ${field}`);
    }
    return value.toLowerCase();
}

function normalizeInteger(value: unknown, field: string): bigint {
    if (typeof value !== 'string' && typeof value !== 'number') {
        throw new Error(`Invalid stock intent ${field}`);
    }
    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
        throw new Error(`Invalid stock intent ${field}`);
    }

    try {
        const parsed = BigInt(value);
        if (parsed < 0n) throw new Error();
        return parsed;
    } catch {
        throw new Error(`Invalid stock intent ${field}`);
    }
}

function assertAddressField(message: Record<string, unknown>, field: string, expected: string) {
    if (normalizeAddress(message[field], field) !== normalizeAddress(expected, field)) {
        throw new Error(`Stock intent ${field} does not match the swap`);
    }
}

function assertTypedSchema(
    types: Record<string, unknown>,
    typeName: string,
    expectedFields: ReadonlyArray<{ name: string; type: string }>,
) {
    const actualFields = types[typeName];
    if (!Array.isArray(actualFields) || actualFields.length !== expectedFields.length) {
        throw new Error(`Invalid stock intent ${typeName} schema`);
    }

    expectedFields.forEach((expectedField, index) => {
        const actualField = actualFields[index];
        if (
            !isRecord(actualField) ||
            actualField.name !== expectedField.name ||
            actualField.type !== expectedField.type
        ) {
            throw new Error(`Invalid stock intent ${expectedField.name} type`);
        }
    });
}

function assertBytes32(value: unknown, field: string) {
    if (typeof value !== 'string' || !/^0x[\da-f]{64}$/i.test(value)) {
        throw new Error(`Invalid stock intent ${field}`);
    }
}

function normalizeCommissionInfos(value: unknown): bigint {
    if (!Array.isArray(value) || value.length === 0) {
        throw new Error('Invalid stock intent commissionInfos');
    }

    const commissionInfos = value.map((commissionInfo) => {
        if (!isRecord(commissionInfo)) throw new Error('Invalid stock intent commissionInfos');
        normalizeInteger(commissionInfo.flag, 'flag');
        return {
            feePercent: normalizeInteger(commissionInfo.feePercent, 'feePercent'),
            referrerWalletAddress: normalizeAddress(commissionInfo.referrerWalletAddress, 'referrerWalletAddress'),
        };
    });

    const fireflyEntries = commissionInfos.filter(
        (commissionInfo) => commissionInfo.referrerWalletAddress === FIREFLY_REFERRER_WALLET_ADDRESS,
    );
    if (fireflyEntries.length !== 1) {
        throw new Error('Unapproved stock intent commissionInfos');
    }

    const totalFeePercent = commissionInfos.reduce((total, commissionInfo) => total + commissionInfo.feePercent, 0n);
    if (totalFeePercent > MAXIMUM_TOTAL_COMMISSION_PERCENT) {
        throw new Error('Unapproved stock intent commissionInfos');
    }

    return totalFeePercent;
}

export function getStockIntentCommissionPercent(signData: StockIntentSignDataInput): number {
    const { message } = parseStockIntentSignData(signData);
    return Number(normalizeCommissionInfos(message.commissionInfos)) / COMMISSION_PERCENT_SCALE;
}

export function parseStockIntentSignData(signData: StockIntentSignDataInput): StockIntentSignData {
    const parsed: unknown = typeof signData === 'string' ? JSON.parse(signData) : signData;
    if (
        !isRecord(parsed) ||
        !isRecord(parsed.domain) ||
        !isRecord(parsed.types) ||
        typeof parsed.primaryType !== 'string' ||
        !isRecord(parsed.message)
    ) {
        throw new Error('Invalid stock intent sign data');
    }

    return {
        domain: parsed.domain,
        types: parsed.types,
        primaryType: parsed.primaryType,
        message: parsed.message,
    };
}

export function getStockIntentChainId(signData: StockIntentSignDataInput) {
    const chainId = parseStockIntentSignData(signData).domain.chainId;
    if (typeof chainId === 'number' && Number.isSafeInteger(chainId) && chainId > 0) return chainId;
    if (typeof chainId !== 'string' || chainId.length === 0) return null;

    try {
        const parsed = BigInt(chainId);
        return parsed > 0n && parsed <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(parsed) : null;
    } catch {
        return null;
    }
}

export function validateStockIntentContext(signData: StockIntentSignDataInput, context: StockIntentContext) {
    const parsed = parseStockIntentSignData(signData);
    if (parsed.primaryType !== 'Order') {
        throw new Error('Invalid stock intent order type');
    }

    assertTypedSchema(parsed.types, 'EIP712Domain', EIP_712_DOMAIN_FIELDS);
    assertTypedSchema(parsed.types, 'Order', ORDER_FIELDS);
    assertTypedSchema(parsed.types, 'CommissionInfo', COMMISSION_INFO_FIELDS);

    if (parsed.domain.name !== OKX_INTENT_DOMAIN_NAME || parsed.domain.version !== OKX_INTENT_DOMAIN_VERSION) {
        throw new Error('Invalid stock intent domain');
    }
    if (normalizeAddress(parsed.domain.verifyingContract, 'verifyingContract') !== OKX_INTENT_VERIFYING_CONTRACT) {
        throw new Error('Invalid stock intent verifyingContract');
    }

    if (getStockIntentChainId(parsed) !== context.chainId) {
        throw new Error('Stock intent chain does not match the swap');
    }

    const { message } = parsed;
    assertAddressField(message, 'owner', context.walletAddress);
    assertAddressField(message, 'receiver', context.receiverAddress);
    assertAddressField(message, 'fromTokenAddress', context.fromTokenAddress);
    assertAddressField(message, 'toTokenAddress', context.toTokenAddress);
    assertBytes32(message.appData, 'appData');
    assertBytes32(message.swapMode, 'swapMode');
    if (message.partiallyFillable !== false) {
        throw new Error('Invalid stock intent partiallyFillable');
    }
    normalizeCommissionInfos(message.commissionInfos);

    if (normalizeInteger(message.fromTokenAmount, 'fromTokenAmount') !== BigInt(context.fromTokenAmount)) {
        throw new Error('Stock intent fromTokenAmount does not match the swap');
    }

    const toTokenAmount = normalizeInteger(message.toTokenAmount, 'toTokenAmount');
    const quotedToTokenAmount = BigInt(context.quotedToTokenAmount);
    const minimumToTokenAmount = BigInt(context.minimumToTokenAmount);
    if (toTokenAmount < minimumToTokenAmount || toTokenAmount > quotedToTokenAmount) {
        throw new Error('Stock intent toTokenAmount is outside the quoted range');
    }

    const validTo = normalizeInteger(message.validTo, 'validTo');
    const nowSeconds = BigInt(context.nowSeconds ?? Math.floor(Date.now() / 1000));
    if (validTo - nowSeconds < MINIMUM_SIGNING_WINDOW_SECONDS) {
        throw new Error('Stock intent quote has expired');
    }
    if (validTo - nowSeconds > MAXIMUM_INTENT_TTL_SECONDS) {
        throw new Error('Stock intent validTo exceeds the maximum TTL');
    }
}

export async function signStockIntent({ walletAddress, signData, request }: SignStockIntentParams) {
    parseStockIntentSignData(signData);
    const typedDataJson = typeof signData === 'string' ? signData : JSON.stringify(signData);
    const signature = await request({
        method: 'eth_signTypedData_v4',
        params: [walletAddress, typedDataJson],
        walletAddress,
    });
    if (typeof signature !== 'string' || signature.length === 0) {
        throw new Error('Failed to sign stock intent quote');
    }
    return signature;
}
