import {
    Keypair,
    PublicKey,
    SystemProgram,
    Transaction,
    TransactionMessage,
    VersionedTransaction,
} from '@solana/web3.js';
import { encodeFunctionData, erc20Abi, stringToHex } from 'viem';
import { describe, expect, it } from 'vitest';

import {
    resolveSignRequestOrigin,
    shortenAddress,
    summarizeEvmTransaction,
    summarizePersonalSignMessage,
    summarizeSolanaMessage,
    summarizeSolanaTransaction,
    summarizeTypedData,
} from '#/helpers/signRequestSummary.js';

const SIWE_MESSAGE = [
    'example.com wants you to sign in with your Ethereum account:',
    '0x1111111111111111111111111111111111111111',
    '',
    'URI: https://example.com',
    'Version: 1',
    'Chain ID: 1',
    'Nonce: 32891756',
].join('\n');

describe('summarizePersonalSignMessage', () => {
    it('decodes hex-encoded UTF-8 text such as a SIWE message', () => {
        const summary = summarizePersonalSignMessage(stringToHex(SIWE_MESSAGE), 1);
        expect(summary).toMatchObject({ kind: 'personalSign', chainId: 1, isHex: false, text: SIWE_MESSAGE });
    });

    it('keeps binary payloads as hex', () => {
        const summary = summarizePersonalSignMessage('0x00ff8001', 1);
        expect(summary).toMatchObject({ isHex: true, text: '0x00ff8001' });
    });

    it('passes plain text through unchanged', () => {
        const summary = summarizePersonalSignMessage('polymarket claim proceed', 137);
        expect(summary).toMatchObject({ isHex: false, text: 'polymarket claim proceed', chainId: 137 });
    });
});

describe('summarizeTypedData', () => {
    const typedData = {
        types: { EIP712Domain: [], Order: [] },
        primaryType: 'Order',
        domain: {
            name: 'Exchange',
            version: '1',
            chainId: 137,
            verifyingContract: '0x4bfb41d5b3570defd03c39a9a4d8de6bd8b8982e',
        },
        message: {
            maker: '0x1111111111111111111111111111111111111111',
            amount: '1000000',
            nested: { a: 1, b: [1, 2, 3] },
            long: 'x'.repeat(200),
            flag: true,
        },
    };

    it('extracts the primary type, domain and top-level message fields', () => {
        const summary = summarizeTypedData(JSON.stringify(typedData), 137);
        expect(summary).toMatchObject({
            kind: 'typedData',
            primaryType: 'Order',
            domainName: 'Exchange',
            domainChainId: '137',
            verifyingContract: '0x4bfb41d5b3570defd03c39a9a4d8de6bd8b8982e',
        });
        expect(summary?.fields).toEqual([
            { key: 'maker', value: '0x1111111111111111111111111111111111111111' },
            { key: 'amount', value: '1000000' },
            { key: 'nested', value: '{"a":1,"b":[1,2,3]}' },
            { key: 'long', value: `${'x'.repeat(80)}…` },
            { key: 'flag', value: 'true' },
        ]);
        expect(summary?.raw).toContain('"primaryType": "Order"');
    });

    it('returns null for malformed JSON', () => {
        expect(summarizeTypedData('{not json', 1)).toBeNull();
        expect(summarizeTypedData('"a string"', 1)).toBeNull();
    });
});

describe('summarizeEvmTransaction', () => {
    it('formats native value, chain and calldata selector', () => {
        const data = encodeFunctionData({
            abi: erc20Abi,
            functionName: 'transfer',
            args: ['0x2222222222222222222222222222222222222222', 5n],
        });
        const summary = summarizeEvmTransaction(
            { to: '0x3333333333333333333333333333333333333333', value: '0xde0b6b3a7640000', data },
            137,
        );
        expect(summary).toMatchObject({
            kind: 'evmTransaction',
            chainId: 137,
            chainName: 'Polygon',
            to: '0x3333333333333333333333333333333333333333',
            valueLabel: '1 POL',
            selector: '0xa9059cbb',
            dataByteLength: 68,
            rawData: data,
        });
        expect(summary.dataPreview?.startsWith('0xa9059cbb')).toBe(true);
        expect(summary.dataPreview?.length).toBeLessThan(data.length);
    });

    it('handles a plain value transfer without calldata', () => {
        const summary = summarizeEvmTransaction({ to: '0x3333333333333333333333333333333333333333', value: '0x0' }, 1);
        expect(summary).toMatchObject({ valueLabel: '0 ETH', dataByteLength: 0 });
        expect(summary.selector).toBeUndefined();
        expect(summary.dataPreview).toBeUndefined();
        expect(summary.rawData).toBeUndefined();
    });
});

describe('summarizeSolanaTransaction', () => {
    const payer = Keypair.generate();
    const recipient = Keypair.generate().publicKey;
    const blockhash = '11111111111111111111111111111111';

    it('summarises a versioned transaction', () => {
        const message = new TransactionMessage({
            payerKey: payer.publicKey,
            recentBlockhash: blockhash,
            instructions: [
                SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: recipient, lamports: 1 }),
                SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: recipient, lamports: 2 }),
            ],
        }).compileToV0Message();
        const transaction = new VersionedTransaction(message);

        const summary = summarizeSolanaTransaction(transaction);
        expect(summary).toMatchObject({
            kind: 'solanaTransaction',
            instructionCount: 2,
            feePayer: payer.publicKey.toBase58(),
            programs: [{ address: SystemProgram.programId.toBase58(), name: 'System Program' }],
        });
        expect(summary.rawBase64).toBe(Buffer.from(transaction.serialize()).toString('base64'));
    });

    it('summarises a legacy transaction and labels unknown programs by address', () => {
        const unknownProgram = new PublicKey('4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T');
        const transaction = new Transaction({ feePayer: payer.publicKey, recentBlockhash: blockhash });
        transaction.add(SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: recipient, lamports: 1 }));
        transaction.add({ programId: unknownProgram, keys: [], data: Buffer.from([1, 2, 3]) });

        const summary = summarizeSolanaTransaction(transaction);
        expect(summary.instructionCount).toBe(2);
        expect(summary.feePayer).toBe(payer.publicKey.toBase58());
        expect(summary.programs).toEqual([
            { address: SystemProgram.programId.toBase58(), name: 'System Program' },
            { address: unknownProgram.toBase58(), name: undefined },
        ]);
        expect(summary.rawBase64).toBeTruthy();
    });
});

describe('summarizeSolanaMessage', () => {
    it('decodes text and falls back to hex', () => {
        expect(summarizeSolanaMessage(new TextEncoder().encode('Sign in to Firefly'))).toMatchObject({
            kind: 'solanaMessage',
            isHex: false,
            text: 'Sign in to Firefly',
        });
        expect(summarizeSolanaMessage(new Uint8Array([0xff, 0xfe, 0x00]))).toMatchObject({
            isHex: true,
            text: '0xfffe00',
        });
    });
});

describe('resolveSignRequestOrigin', () => {
    it('falls back to Firefly when the host passed nothing', () => {
        expect(resolveSignRequestOrigin(undefined)).toEqual({ label: 'Firefly', isFirstParty: true });
        expect(resolveSignRequestOrigin('')).toEqual({ label: 'Firefly', isFirstParty: true });
    });

    it('treats firefly.social and its subdomains as first party', () => {
        expect(resolveSignRequestOrigin('firefly.social')).toEqual({ label: 'firefly.social', isFirstParty: true });
        expect(resolveSignRequestOrigin('https://app.firefly.social/path')).toEqual({
            label: 'app.firefly.social',
            isFirstParty: true,
        });
    });

    it('flags any other host', () => {
        expect(resolveSignRequestOrigin('evil-firefly.social')).toEqual({
            label: 'evil-firefly.social',
            isFirstParty: false,
        });
        expect(resolveSignRequestOrigin('firefly.social.attacker.com').isFirstParty).toBe(false);
        expect(resolveSignRequestOrigin('localhost').isFirstParty).toBe(false);
    });
});

describe('shortenAddress', () => {
    it('shortens long addresses and keeps short ones', () => {
        expect(shortenAddress('0x1111111111111111111111111111111111111111')).toBe('0x1111…1111');
        expect(shortenAddress('short')).toBe('short');
    });
});
