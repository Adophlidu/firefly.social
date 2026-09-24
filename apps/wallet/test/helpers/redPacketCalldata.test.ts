import { encodeFunctionData, erc20Abi, parseAbiItem, toFunctionSelector, zeroAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import { tryParseRedPacketCreateFromCalldata } from '#/helpers/evm/redPacketCalldata.js';

const createRedPacket = parseAbiItem(
    'function create_red_packet(address _public_key, uint256 _number, bool _ifrandom, uint256 _duration, bytes32 _seed, string _message, string _name, uint256 _token_type, address _token_addr, uint256 _total_tokens) payable',
);
const publicKey = '0x1111111111111111111111111111111111111111' as const;
const token = '0x2222222222222222222222222222222222222222' as const;
const seed = `0x${'ab'.repeat(32)}` as const;

function encode(tokenType: bigint, tokenAddress: `0x${string}`, total: bigint) {
    return encodeFunctionData({
        abi: [createRedPacket],
        functionName: 'create_red_packet',
        args: [publicKey, 5n, true, 86400n, seed, 'Best wishes!', 'alice', tokenType, tokenAddress, total],
    });
}

describe('tryParseRedPacketCreateFromCalldata', () => {
    it('uses the selector the free-gas decoder recognises', () => {
        expect(toFunctionSelector(createRedPacket)).toBe('0x5db05aba');
    });

    it('decodes a native-token red packet', () => {
        expect(tryParseRedPacketCreateFromCalldata(encode(0n, zeroAddress, 10n ** 18n))).toEqual({
            publicKey,
            shares: 5n,
            isRandom: true,
            duration: 86400n,
            message: 'Best wishes!',
            name: 'alice',
            tokenType: 0,
            tokenAddress: zeroAddress,
            totalAmount: 10n ** 18n,
        });
    });

    it('decodes an ERC-20 red packet', () => {
        expect(tryParseRedPacketCreateFromCalldata(encode(1n, token, 2_500_000n))).toMatchObject({
            tokenType: 1,
            tokenAddress: token,
            totalAmount: 2_500_000n,
            shares: 5n,
        });
    });

    it('returns null for junk, truncated or foreign calldata', () => {
        expect(tryParseRedPacketCreateFromCalldata(undefined)).toBeNull();
        expect(tryParseRedPacketCreateFromCalldata('0x')).toBeNull();
        expect(tryParseRedPacketCreateFromCalldata('0x5db05aba1234')).toBeNull();
        expect(
            tryParseRedPacketCreateFromCalldata(
                encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [publicKey, 1n] }),
            ),
        ).toBeNull();
    });

    it('returns null for an unknown token type', () => {
        expect(tryParseRedPacketCreateFromCalldata(encode(2n, token, 1n))).toBeNull();
    });
});
