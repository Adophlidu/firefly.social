import { describe, expect, it, vi } from 'vitest';

import {
    getStockIntentCommissionPercent,
    getStockIntentChainId,
    parseStockIntentSignData,
    signStockIntent,
    validateStockIntentContext,
} from '../../src/helpers/swap/signStockIntent.js';

const signData = {
    domain: { name: 'Stock intent', chainId: '0x38' },
    types: { Order: [{ name: 'sellToken', type: 'address' }] },
    primaryType: 'Order',
    message: { sellToken: '0x1234' },
};

const nowSeconds = 2_000_000_000;
const walletAddress = '0x1111111111111111111111111111111111111111';
const receiverAddress = '0x2222222222222222222222222222222222222222';
const fromTokenAddress = '0x3333333333333333333333333333333333333333';
const toTokenAddress = '0x4444444444444444444444444444444444444444';
const observedCommissionInfos = [
    {
        feePercent: '4000000',
        referrerWalletAddress: '0xd062f5fa55ce562ef27f2ef946da26ef9ea2caaa',
        flag: '72370055773322622139731865630429942408293740416025352524660990004945706024960',
    },
    {
        feePercent: '1000000',
        referrerWalletAddress: '0xfa00a9ed787f3793db668bff3e6e6e7db0f92a1b',
        flag: '72822368621905888528105189790620129548345576293625510977940121192476616687616',
    },
] as const;

function createValidIntentSignData() {
    return {
        domain: {
            name: 'OKX Intent Swap',
            version: 'v1.0.0',
            chainId: 56,
            verifyingContract: '0x25ed72c3f671b626810a6db597dcfd50f215a423',
        },
        types: {
            EIP712Domain: [
                { name: 'name', type: 'string' },
                { name: 'version', type: 'string' },
                { name: 'chainId', type: 'uint256' },
                { name: 'verifyingContract', type: 'address' },
            ],
            Order: [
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
            ],
            CommissionInfo: [
                { name: 'feePercent', type: 'uint256' },
                { name: 'referrerWalletAddress', type: 'address' },
                { name: 'flag', type: 'uint256' },
            ],
        },
        primaryType: 'Order',
        message: {
            fromTokenAddress,
            toTokenAddress,
            owner: walletAddress,
            receiver: receiverAddress,
            fromTokenAmount: '1000000',
            toTokenAmount: '1950000000000000000',
            validTo: nowSeconds + 170,
            appData: `0x${'0'.repeat(64)}`,
            swapMode: `0x${'1'.repeat(64)}`,
            partiallyFillable: false,
            commissionInfos: observedCommissionInfos.map((commissionInfo) => ({ ...commissionInfo })),
        },
    };
}

const intentContext = {
    chainId: 56,
    walletAddress,
    receiverAddress,
    fromTokenAddress,
    toTokenAddress,
    fromTokenAmount: '1000000',
    quotedToTokenAmount: '2000000000000000000',
    minimumToTokenAmount: '1900000000000000000',
    nowSeconds,
};

describe('signStockIntent', () => {
    it('parses string and object sign data without rebuilding the payload', () => {
        expect(parseStockIntentSignData(signData)).toEqual(signData);
        expect(parseStockIntentSignData(JSON.stringify(signData))).toEqual(signData);
    });

    it('accepts hexadecimal and decimal domain chain IDs', () => {
        expect(getStockIntentChainId(signData)).toBe(56);
        expect(getStockIntentChainId({ ...signData, domain: { ...signData.domain, chainId: '1' } })).toBe(1);
        expect(getStockIntentChainId({ ...signData, domain: { ...signData.domain, chainId: 8453 } })).toBe(8453);
    });

    it('passes the complete original JSON string to the wallet', async () => {
        const request = vi.fn().mockResolvedValue('0xsigned');
        const original = JSON.stringify(signData);

        await expect(signStockIntent({ walletAddress: '0xwallet', signData: original, request })).resolves.toBe(
            '0xsigned',
        );
        expect(request).toHaveBeenCalledWith({
            method: 'eth_signTypedData_v4',
            params: ['0xwallet', original],
            walletAddress: '0xwallet',
        });
    });

    it('rejects incomplete sign data before opening the wallet', async () => {
        const request = vi.fn();

        await expect(
            signStockIntent({
                walletAddress: '0xwallet',
                signData: JSON.stringify({ domain: {}, message: {} }),
                request,
            }),
        ).rejects.toThrow('Invalid stock intent sign data');
        expect(request).not.toHaveBeenCalled();
    });
});

describe('validateStockIntentContext', () => {
    it('accepts the complete OKX Order shape with a realistic lifetime', () => {
        expect(() => validateStockIntentContext(createValidIntentSignData(), intentContext)).not.toThrow();
        expect(getStockIntentCommissionPercent(createValidIntentSignData())).toBe(0.05);
    });

    it.each([
        ['name', { name: 'Unknown Intent' }],
        ['version', { version: 'v2.0.0' }],
        ['verifying contract', { verifyingContract: '0x5555555555555555555555555555555555555555' }],
    ])('rejects an untrusted domain %s', (_field, domainOverrides) => {
        const intent = createValidIntentSignData();
        intent.domain = { ...intent.domain, ...domainOverrides };

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(/stock intent/i);
    });

    it('requires the observed EIP-712 schemas in their exact field order', () => {
        const intent = createValidIntentSignData();
        intent.types.Order = [...intent.types.Order].reverse();

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(
            'Invalid stock intent fromTokenAddress type',
        );
    });

    it.each([
        ['appData', { appData: '0x1234' }],
        ['swapMode', { swapMode: 'not-bytes32' }],
        ['partiallyFillable', { partiallyFillable: 'false' }],
        ['partially fillable order', { partiallyFillable: true }],
        ['commissionInfos', { commissionInfos: [{ feePercent: '-1' }] }],
    ])('rejects malformed %s data', (_field, messageOverrides) => {
        const intent = createValidIntentSignData();
        intent.message = { ...intent.message, ...messageOverrides };

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(/stock intent/i);
    });

    it('ignores the OKX flag and any entries OKX appends next to the Firefly one', () => {
        const intent = createValidIntentSignData();
        intent.message.commissionInfos = [
            { ...intent.message.commissionInfos[0], flag: '1' },
            {
                feePercent: '2500000',
                referrerWalletAddress: '0x5555555555555555555555555555555555555555',
                flag: '9999',
            },
        ];

        expect(() => validateStockIntentContext(intent, intentContext)).not.toThrow();
        expect(getStockIntentCommissionPercent(intent)).toBe(0.065);
    });

    it('accepts the Firefly entry in any position', () => {
        const intent = createValidIntentSignData();
        intent.message.commissionInfos.reverse();

        expect(() => validateStockIntentContext(intent, intentContext)).not.toThrow();
    });

    it.each([
        ['missing', (infos: Array<Record<string, string>>) => infos.slice(1)],
        [
            'replaced',
            (infos: Array<Record<string, string>>) => [
                { ...infos[0], referrerWalletAddress: '0x5555555555555555555555555555555555555555' },
                infos[1],
            ],
        ],
        ['duplicated', (infos: Array<Record<string, string>>) => [infos[0], { ...infos[0], feePercent: '1' }]],
    ])('rejects a %s Firefly commission entry before signing', (_case, transform) => {
        const intent = createValidIntentSignData();
        intent.message.commissionInfos = transform(intent.message.commissionInfos);

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(
            'Unapproved stock intent commissionInfos',
        );
    });

    it('rejects a total commission above the cap', () => {
        const intent = createValidIntentSignData();
        intent.message.commissionInfos = [
            { ...intent.message.commissionInfos[0], feePercent: '9000000' },
            { ...intent.message.commissionInfos[1], feePercent: '1000001' },
        ];

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(
            'Unapproved stock intent commissionInfos',
        );
    });

    it('rejects an empty commission list', () => {
        const intent = createValidIntentSignData();
        intent.message.commissionInfos = [];

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow('Invalid stock intent commissionInfos');
    });

    it('requires enough time to sign before the quote expires', () => {
        const intent = createValidIntentSignData();
        intent.message.validTo = nowSeconds + 29;

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow('Stock intent quote has expired');
    });

    it('rejects an implausibly long quote lifetime', () => {
        const intent = createValidIntentSignData();
        intent.message.validTo = nowSeconds + 301;

        expect(() => validateStockIntentContext(intent, intentContext)).toThrow(
            'Stock intent validTo exceeds the maximum TTL',
        );
    });
});
