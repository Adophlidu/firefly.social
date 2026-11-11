import { describe, expect, it } from 'vitest';

import {
    describeFrameV1,
    describeMiniApp,
    resolveMiniAppRpcPolicy,
    summarizeMiniAppRequest,
} from '#/helpers/miniAppRpc.js';
import type { FrameV1, FrameV2 } from '#/types/frame.js';

describe('resolveMiniAppRpcPolicy', () => {
    it('requires confirmation for signing, sending and wallet-changing methods', () => {
        for (const method of [
            'eth_sendTransaction',
            'eth_signTransaction',
            'eth_sign',
            'personal_sign',
            'eth_signTypedData',
            'eth_signTypedData_v3',
            'eth_signTypedData_v4',
            'wallet_addEthereumChain',
            'wallet_watchAsset',
            'wallet_sendCalls',
        ]) {
            expect(resolveMiniAppRpcPolicy(method), method).toBe('confirm');
        }
    });

    it('forwards account, chain and read-only calls without confirmation', () => {
        for (const method of [
            'eth_requestAccounts',
            'eth_accounts',
            'eth_chainId',
            'wallet_switchEthereumChain',
            'wallet_getCapabilities',
            'wallet_getCallsStatus',
            'eth_call',
            'eth_estimateGas',
            'eth_getBalance',
            'eth_getTransactionReceipt',
            'eth_blockNumber',
        ]) {
            expect(resolveMiniAppRpcPolicy(method), method).toBe('allow');
        }
    });

    it('rejects everything else, including host-internal and unknown methods', () => {
        for (const method of [
            'firefly_frameSwitchWallet',
            'metamask_watchAsset',
            'eth_decrypt',
            'eth_getEncryptionPublicKey',
            'eth_subscribe',
            'wallet_requestPermissions',
            'made_up',
            '',
        ]) {
            expect(resolveMiniAppRpcPolicy(method), method).toBe('reject');
        }
    });
});

describe('describeMiniApp', () => {
    const frame = {
        x_url: 'https://cast.example/post/1',
        x_version: 2,
        version: 'next',
        imageUrl: 'https://mini.example/og.png',
        button: {
            title: 'Open',
            action: { type: 'launch_frame', name: 'Button name', url: 'https://mini.example:8443/app?x=1' },
        },
    } as unknown as FrameV2;

    it('uses the iframe URL origin and the manifest name when present', () => {
        expect(describeMiniApp({ ...frame, x_manifest: { frame: { name: 'Manifest name' } } } as FrameV2)).toEqual({
            name: 'Manifest name',
            origin: 'https://mini.example:8443',
            host: 'mini.example:8443',
        });
    });

    it('falls back to the button action name without a manifest', () => {
        expect(describeMiniApp(frame).name).toBe('Button name');
    });
});

describe('describeFrameV1', () => {
    const frame = { url: 'https://frames.example/tx?id=1', title: 'Mint now' } as FrameV1;

    it('names the frame host, never the site', () => {
        expect(describeFrameV1(frame)).toEqual({
            name: 'Mint now',
            origin: 'https://frames.example',
            host: 'frames.example',
        });
    });

    it('falls back to the host without a title', () => {
        expect(describeFrameV1({ ...frame, title: '' }).name).toBe('frames.example');
    });

    it('summarizes the Frame V1 tx and typed-data requests shown in the dialog', () => {
        expect(
            summarizeMiniAppRequest('eth_sendTransaction', [
                { from: '0xf1', to: '0x1111111111111111111111111111111111111111', value: '0xde0b6b3a7640000' },
            ]),
        ).toMatchObject({ kind: 'transaction', to: '0x1111111111111111111111111111111111111111', value: '1' });
        expect(
            summarizeMiniAppRequest('eth_signTypedData_v4', [
                '0xf1',
                JSON.stringify({ domain: { name: 'Permit2' }, primaryType: 'PermitSingle' }),
            ]),
        ).toEqual({ kind: 'typedData', primaryType: 'PermitSingle', domainName: 'Permit2' });
    });
});

describe('summarizeMiniAppRequest', () => {
    it('summarises a transaction with value in ETH and truncated calldata', () => {
        expect(
            summarizeMiniAppRequest('eth_sendTransaction', [
                {
                    to: '0x1111111111111111111111111111111111111111',
                    value: '0xde0b6b3a7640000',
                    data: '0xa9059cbb000000000000000000000000222222222222222222222222222222222222222200',
                },
            ]),
        ).toEqual({
            kind: 'transaction',
            to: '0x1111111111111111111111111111111111111111',
            value: '1',
            data: '0xa9059cbb000000000000…',
        });
    });

    it('leaves out empty calldata and tolerates malformed params', () => {
        expect(summarizeMiniAppRequest('eth_sendTransaction', [{ to: '0x1', data: '0x', value: 'oops' }])).toEqual({
            kind: 'transaction',
            to: '0x1',
            value: 'oops',
            data: undefined,
        });
        expect(summarizeMiniAppRequest('eth_sendTransaction', 'nope')).toEqual({ kind: 'transaction' });
        expect(summarizeMiniAppRequest('eth_sendTransaction', [null])).toEqual({ kind: 'transaction' });
    });

    it('counts the calls of a wallet_sendCalls batch', () => {
        expect(
            summarizeMiniAppRequest('wallet_sendCalls', [{ calls: [{ to: '0xa', value: '0x0' }, { to: '0xb' }] }]),
        ).toEqual({ kind: 'transaction', to: '0xa', value: '0', data: undefined, calls: 2 });
    });

    it('decodes a hex personal_sign message and truncates long text', () => {
        expect(summarizeMiniAppRequest('personal_sign', ['0x68656c6c6f', '0xabc'])).toEqual({
            kind: 'message',
            text: 'hello',
        });
        const long = 'x'.repeat(300);
        expect(summarizeMiniAppRequest('personal_sign', [long, '0xabc'])).toEqual({
            kind: 'message',
            text: `${'x'.repeat(200)}…`,
        });
    });

    it('keeps binary eth_sign payloads as hex', () => {
        expect(summarizeMiniAppRequest('eth_sign', ['0xabc', '0x00ff10'])).toEqual({
            kind: 'message',
            text: '0x00ff10',
        });
    });

    it('extracts the primary type and domain name of typed data', () => {
        const typedData = { domain: { name: 'Permit2' }, primaryType: 'PermitSingle', types: {}, message: {} };
        expect(summarizeMiniAppRequest('eth_signTypedData_v4', ['0xabc', JSON.stringify(typedData)])).toEqual({
            kind: 'typedData',
            primaryType: 'PermitSingle',
            domainName: 'Permit2',
        });
        expect(summarizeMiniAppRequest('eth_signTypedData_v4', ['0xabc', '{not json'])).toEqual({ kind: 'typedData' });
    });

    it('describes chain and asset requests', () => {
        expect(summarizeMiniAppRequest('wallet_addEthereumChain', [{ chainId: '0x2105', chainName: 'Base' }])).toEqual({
            kind: 'chain',
            chainId: '0x2105',
            chainName: 'Base',
        });
        expect(
            summarizeMiniAppRequest('wallet_watchAsset', { type: 'ERC20', options: { address: '0xt', symbol: 'TKN' } }),
        ).toEqual({ kind: 'asset', address: '0xt', symbol: 'TKN' });
    });

    it('falls back to a generic summary', () => {
        expect(summarizeMiniAppRequest('eth_chainId', [])).toEqual({ kind: 'generic' });
    });
});
