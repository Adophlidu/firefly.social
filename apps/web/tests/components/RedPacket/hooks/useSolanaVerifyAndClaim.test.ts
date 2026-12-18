/// @vitest-environment jsdom
import { Source, TokenType } from '@dimensiondev/enums';
import { EthereumSchemaType } from '@dimensiondev/web3/enums';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { RedPacketJSONPayload } from '#/providers/types/FireflyRedPacket.js';

const mocks = vi.hoisted(() => ({
    recheckClaimStatus: vi.fn(),
    signClaimMessage: vi.fn(),
    enqueueWarningMessage: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    claimWithNativeToken: vi.fn(),
    claimWithSplToken: vi.fn(),
}));

vi.mock('#/components/RedPacket/hooks/useClaimStrategyStatus.js', () => ({
    useClaimStrategyStatus: () => ({
        data: undefined,
        isFetching: false,
        refetch: mocks.recheckClaimStatus,
    }),
}));

vi.mock('#/configs/queryClient.js', () => ({
    queryClient: {
        refetchQueries: vi.fn(),
    },
}));

vi.mock('#/connectors/PrivySolanaWalletAdapter.js', () => ({
    privySolanaProvider: {
        publicKey: { toBase58: () => 'So11111111111111111111111111111111111111112' },
        connect: vi.fn(),
    },
}));

vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueWarningMessage: mocks.enqueueWarningMessage,
    enqueueErrorMessage: mocks.enqueueErrorMessage,
}));

vi.mock('#/hooks/appkit/usePrivyAppkitAccountByNetwork.js', () => ({
    usePrivyAppkitAccountByNetwork: () => ({
        account: { address: 'So11111111111111111111111111111111111111112' },
    }),
}));

vi.mock('#/providers/ethereum/signClaimMessage.js', () => ({
    signClaimMessage: mocks.signClaimMessage,
}));

vi.mock('#/providers/solana/red-packet/claimWithNativeToken.js', () => ({
    claimWithNativeToken: mocks.claimWithNativeToken,
}));

vi.mock('#/providers/solana/red-packet/claimWithSplToken.js', () => ({
    claimWithSplToken: mocks.claimWithSplToken,
}));

vi.mock('#/providers/solana/red-packet/getClaimedRecord.js', () => ({
    getClaimedRecord: vi.fn(),
}));

const { useSolanaVerifyAndClaim } = await import('#/components/RedPacket/hooks/useSolanaVerifyAndClaim.js');

const payload: RedPacketJSONPayload = {
    contract_address: '',
    contract_version: 4,
    rpid: 'So11111111111111111111111111111111111111112',
    txid: 'tx',
    shares: 5,
    is_random: true,
    total: '100',
    creation_time: 1_700_000_000_000,
    duration: 86_400,
    sender: {
        address: 'So11111111111111111111111111111111111111112',
        name: 'alice',
        message: 'hi',
    },
    token: {
        id: '101.11111111111111111111111111111111',
        type: TokenType.Fungible,
        chainId: 101,
        address: '11111111111111111111111111111111',
        name: 'SOL',
        symbol: 'SOL',
        decimals: 9,
        schema: EthereumSchemaType.Native,
    },
};

describe('useSolanaVerifyAndClaim', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('does not call signClaimMessage when recheckClaimStatus returns canClaim=false', async () => {
        mocks.recheckClaimStatus.mockResolvedValue({
            data: {
                code: 0,
                data: {
                    canClaim: false,
                    claimStrategyStatus: [{ type: 'profileFollow', payload: [], result: false }],
                },
            },
        });

        const { result } = renderHook(() => useSolanaVerifyAndClaim(payload, Source.Farcaster, true));
        const claimResult = await result.current[1]();

        expect(claimResult).toEqual({ canClaim: false });
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
        expect(mocks.enqueueWarningMessage).toHaveBeenCalledTimes(1);
    });

    test('does not call signClaimMessage when recheckClaimStatus returns missing data', async () => {
        mocks.recheckClaimStatus.mockResolvedValue({ data: undefined });

        const { result } = renderHook(() => useSolanaVerifyAndClaim(payload, Source.Farcaster, true));
        const claimResult = await result.current[1]();

        expect(claimResult).toEqual({ canClaim: false });
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
        expect(mocks.enqueueErrorMessage).toHaveBeenCalledTimes(1);
    });
});
