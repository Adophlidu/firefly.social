import { encodeFunctionData, erc20Abi, parseAbiItem, zeroAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import {
    parseSponsorableHostTransaction,
    shouldDeferToHostTransactionReview,
} from '#/helpers/freeGas/hostSponsoredTransaction.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

const wallet = '0x1111111111111111111111111111111111111111';
const contract = '0x2222222222222222222222222222222222222222';
const foreign = '0x3333333333333333333333333333333333333333';
const transferData = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [wallet, 1n] });
const approveData = encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [wallet, 1n] });
const redPacketData = encodeFunctionData({
    abi: [
        parseAbiItem(
            'function create_red_packet(address, uint256, bool, uint256, bytes32, string, string, uint256, address, uint256) payable',
        ),
    ],
    args: [wallet, 3n, false, 60n, `0x${'00'.repeat(32)}`, 'hi', 'bob', 0n, zeroAddress, 1n],
});

describe('parseSponsorableHostTransaction', () => {
    it('defaults from to the connected wallet', () => {
        expect(parseSponsorableHostTransaction({ to: contract, data: transferData }, wallet)).toEqual({
            txType: FreeGasTxType.TokenTransfer,
            data: transferData,
            from: wallet,
            to: contract,
        });
    });

    it('rejects missing or invalid fields', () => {
        expect(parseSponsorableHostTransaction({ to: contract }, wallet)).toBeNull();
        expect(parseSponsorableHostTransaction({ to: contract, data: 'nothex' }, wallet)).toBeNull();
        expect(parseSponsorableHostTransaction({ data: transferData }, wallet)).toBeNull();
        expect(parseSponsorableHostTransaction({ to: 'nope', data: transferData }, wallet)).toBeNull();
        expect(parseSponsorableHostTransaction({ to: contract, data: transferData }, '')).toBeNull();
        expect(parseSponsorableHostTransaction({ to: contract, data: '0xdeadbeef' }, wallet)).toBeNull();
    });

    it('rejects a from that is not the connected wallet', () => {
        expect(parseSponsorableHostTransaction({ from: foreign, to: contract, data: transferData }, wallet)).toBeNull();
    });
});

describe('shouldDeferToHostTransactionReview', () => {
    it('defers transfers and red packets', () => {
        expect(shouldDeferToHostTransactionReview({ to: contract, data: transferData }, wallet)).toBe(true);
        expect(shouldDeferToHostTransactionReview({ to: contract, data: redPacketData }, wallet)).toBe(true);
    });

    it('keeps the generic review for approvals, unknown calls and invalid transactions', () => {
        expect(shouldDeferToHostTransactionReview({ to: contract, data: approveData }, wallet)).toBe(false);
        expect(shouldDeferToHostTransactionReview({ to: contract, data: '0xdeadbeef' }, wallet)).toBe(false);
        expect(shouldDeferToHostTransactionReview({ to: contract }, wallet)).toBe(false);
        expect(shouldDeferToHostTransactionReview({ to: 'nope', data: transferData }, wallet)).toBe(false);
        expect(shouldDeferToHostTransactionReview({ from: 'nope', to: contract, data: redPacketData }, wallet)).toBe(
            false,
        );
        // A foreign from never reaches the sponsored review, so it must keep the generic one.
        expect(shouldDeferToHostTransactionReview({ from: foreign, to: contract, data: transferData }, wallet)).toBe(
            false,
        );
    });
});
