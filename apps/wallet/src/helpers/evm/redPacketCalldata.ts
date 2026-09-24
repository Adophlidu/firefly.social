import { type Address, decodeFunctionData, type Hex } from 'viem';

const CREATE_RED_PACKET_SELECTOR = '0x5db05aba';

const createRedPacketAbi = [
    {
        type: 'function',
        name: 'create_red_packet',
        stateMutability: 'payable',
        inputs: [
            { name: '_public_key', type: 'address' },
            { name: '_number', type: 'uint256' },
            { name: '_ifrandom', type: 'bool' },
            { name: '_duration', type: 'uint256' },
            { name: '_seed', type: 'bytes32' },
            { name: '_message', type: 'string' },
            { name: '_name', type: 'string' },
            { name: '_token_type', type: 'uint256' },
            { name: '_token_addr', type: 'address' },
            { name: '_total_tokens', type: 'uint256' },
        ],
        outputs: [],
    },
] as const;

export interface RedPacketCreateCall {
    publicKey: Address;
    shares: bigint;
    isRandom: boolean;
    duration: bigint;
    message: string;
    name: string;
    /** 0 = native token (tokenAddress is the zero address), 1 = ERC-20. */
    tokenType: 0 | 1;
    tokenAddress: Address;
    totalAmount: bigint;
}

/**
 * Decode `create_red_packet` calldata (Lucky Drop creation). Returns null for any
 * other selector, malformed calldata or an unknown token type.
 */
export function tryParseRedPacketCreateFromCalldata(data: Hex | undefined): RedPacketCreateCall | null {
    if (!data?.toLowerCase().startsWith(CREATE_RED_PACKET_SELECTOR)) return null;

    try {
        const { args } = decodeFunctionData({ abi: createRedPacketAbi, data });
        const [publicKey, shares, isRandom, duration, , message, name, tokenType, tokenAddress, totalAmount] = args;
        if (tokenType !== 0n && tokenType !== 1n) return null;
        return {
            publicKey,
            shares,
            isRandom,
            duration,
            message,
            name,
            tokenType: tokenType === 0n ? 0 : 1,
            tokenAddress,
            totalAmount,
        };
    } catch {
        return null;
    }
}
