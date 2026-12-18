/// @vitest-environment jsdom
import { NetworkType, Source, TokenType } from '@dimensiondev/enums';
import { EthereumSchemaType } from '@dimensiondev/web3/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { ParseResult, RedPacketJSONPayload } from '#/providers/types/FireflyRedPacket.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface AvailabilityMock {
    balance: string;
    total: string;
    claimed: string;
    expired: boolean;
    claimed_amount: string;
}

const mocks = vi.hoisted(() => ({
    account: '0x1111111111111111111111111111111111111111',
    connectedAccount: '0x2222222222222222222222222222222222222222',
    availability: {
        balance: '100',
        total: '100',
        claimed: '0',
        expired: false,
        claimed_amount: '0',
    } as AvailabilityMock | undefined,
    parsed: {
        redpacket: {
            isClaimed: false,
            isFireflyClaimed: false,
            isEmpty: false,
            isExpired: false,
            isBlacklist: false,
        },
    } as ParseResult | null | undefined,
    isParsing: false,
    strategyData: {
        code: 0,
        data: {
            canClaim: true,
            claimStrategyStatus: [],
        },
    } as { code: number; data: { canClaim: boolean; claimStrategyStatus: unknown[] } } | null | undefined,
    isSponsorable: false,
    isSponsorablePending: false,
    signClaimMessage: vi.fn<() => Promise<{ signedMessage: string } | undefined>>(),
}));

vi.mock('#/hooks/appkit/usePrivyAppkitAccountByNetwork.js', () => ({
    usePrivyAppkitAccountByNetwork: () => ({
        account: mocks.account ? { address: mocks.account } : undefined,
    }),
}));

vi.mock('#/hooks/useChainContext.js', () => ({
    useChainContext: () => ({
        account: mocks.connectedAccount,
    }),
}));

vi.mock('#/components/RedPacket/hooks/useAvailability.js', () => ({
    useAvailability: () => ({
        data: mocks.availability,
        refetch: vi.fn(),
    }),
}));

vi.mock('#/components/RedPacket/hooks/useParseRedPacket.js', () => ({
    useParseRedPacket: () => ({
        parsed: mocks.parsed,
        isLoading: mocks.isParsing,
    }),
}));

vi.mock('#/components/RedPacket/hooks/useClaimStrategyStatus.js', () => ({
    useClaimStrategyStatus: () => ({
        data: mocks.strategyData,
        refetch: vi.fn(),
        isFetching: false,
        isLoading: false,
    }),
}));

vi.mock('#/components/RedPacket/hooks/useCheckSponsorableGasFee.js', () => ({
    useCheckSponsorableGasFee: () => ({
        data: mocks.isSponsorable,
        isPending: mocks.isSponsorablePending,
    }),
}));

vi.mock('#/providers/ethereum/signClaimMessage.js', () => ({
    signClaimMessage: mocks.signClaimMessage,
}));

const { useAvailabilityComputed } = await import('#/components/RedPacket/hooks/useAvailabilityComputed.js');

function createPayload(overrides: Partial<RedPacketJSONPayload> = {}): RedPacketJSONPayload {
    return {
        contract_address: '0x3333333333333333333333333333333333333333',
        contract_version: 4,
        rpid: '0xabcdef',
        txid: '0xtx',
        shares: 5,
        is_random: true,
        total: '100',
        creation_time: 1_700_000_000_000,
        duration: 86_400,
        sender: {
            address: '0x4444444444444444444444444444444444444444',
            name: 'alice',
            message: 'hi',
        },
        token: {
            id: '8453.0x0000000000000000000000000000000000000000',
            type: TokenType.Fungible,
            chainId: 8453,
            address: '0x0000000000000000000000000000000000000000',
            name: 'ETH',
            symbol: 'ETH',
            decimals: 18,
            schema: EthereumSchemaType.Native,
        },
        ...overrides,
    };
}

const mockPost = {
    source: Source.Farcaster,
} as Post;

function createWrapper(client: QueryClient) {
    return function Wrapper({ children }: { children: ReactNode }) {
        return createElement(QueryClientProvider, { client }, children);
    };
}

describe('useAvailabilityComputed', () => {
    let client: QueryClient;

    beforeEach(() => {
        vi.clearAllMocks();
        client = new QueryClient({
            defaultOptions: {
                queries: {
                    retry: 3,
                    retryDelay: 0,
                },
            },
        });
        mocks.account = '0x1111111111111111111111111111111111111111';
        mocks.connectedAccount = '0x2222222222222222222222222222222222222222';
        mocks.availability = {
            balance: '100',
            total: '100',
            claimed: '0',
            expired: false,
            claimed_amount: '0',
        };
        mocks.parsed = {
            redpacket: {
                isClaimed: false,
                isFireflyClaimed: false,
                isEmpty: false,
                isExpired: false,
                isBlacklist: false,
            },
        } as ParseResult;
        mocks.isParsing = false;
        mocks.strategyData = {
            code: 0,
            data: {
                canClaim: true,
                claimStrategyStatus: [],
            },
        };
        mocks.isSponsorable = false;
        mocks.isSponsorablePending = false;
        mocks.signClaimMessage.mockResolvedValue({ signedMessage: '0xsigned' });
    });

    test('does not call signClaimMessage when strategy check returns canClaim=false, while keeping computed.canClaim true for requirements UI', async () => {
        mocks.strategyData = {
            code: 0,
            data: {
                canClaim: false,
                claimStrategyStatus: [],
            },
        };

        const { result } = renderHook(() => useAvailabilityComputed(createPayload(), mockPost), {
            wrapper: createWrapper(client),
        });

        await Promise.resolve();
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
        expect(result.current.computed.canClaim).toBe(true);
        expect(result.current.password).toBeUndefined();
    });

    test('does not call signClaimMessage while strategy check is still unresolved', async () => {
        mocks.strategyData = undefined;

        renderHook(() => useAvailabilityComputed(createPayload(), mockPost), {
            wrapper: createWrapper(client),
        });

        await Promise.resolve();
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
    });

    test.each([
        [
            'expired',
            () => {
                mocks.availability = { balance: '100', total: '100', claimed: '0', expired: true, claimed_amount: '0' };
            },
        ],
        [
            'empty',
            () => {
                mocks.availability = {
                    balance: '0',
                    total: '100',
                    claimed: '100',
                    expired: false,
                    claimed_amount: '0',
                };
            },
        ],
        [
            'claimed',
            () => {
                mocks.parsed = {
                    redpacket: { isClaimed: true, isFireflyClaimed: false, isBlacklist: false },
                } as ParseResult;
            },
        ],
        [
            'firefly claimed',
            () => {
                mocks.parsed = {
                    redpacket: { isClaimed: false, isFireflyClaimed: true, isBlacklist: false },
                } as ParseResult;
            },
        ],
        [
            'blacklisted',
            () => {
                mocks.parsed = {
                    redpacket: { isClaimed: false, isFireflyClaimed: false, isBlacklist: true },
                } as ParseResult;
            },
        ],
        [
            'sponsorable (gasless)',
            () => {
                mocks.isSponsorable = true;
            },
        ],
        [
            'sponsorable check still pending',
            () => {
                mocks.isSponsorablePending = true;
            },
        ],
        [
            'parse still loading',
            () => {
                mocks.isParsing = true;
                mocks.parsed = undefined;
            },
        ],
        [
            'no wallet account',
            () => {
                mocks.account = '';
            },
        ],
    ])('does not call signClaimMessage for centralized EVM red packet when %s', async (_label, setup) => {
        setup();

        renderHook(() => useAvailabilityComputed(createPayload(), mockPost), {
            wrapper: createWrapper(client),
        });

        await Promise.resolve();
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
    });

    test('does not call signClaimMessage for centralized Solana red packets even when claimable', async () => {
        const solanaPayload = createPayload({
            network: NetworkType.Solana,
            accountId: 'So11111111111111111111111111111111111111112',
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
        });

        renderHook(() => useAvailabilityComputed(solanaPayload, mockPost), {
            wrapper: createWrapper(client),
        });

        await Promise.resolve();
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();
    });

    test('fetches signClaimMessage once strategy canClaim transitions from false to true', async () => {
        mocks.strategyData = {
            code: 0,
            data: {
                canClaim: false,
                claimStrategyStatus: [],
            },
        };
        const payload = createPayload();
        const { result, rerender } = renderHook(() => useAvailabilityComputed(payload, mockPost), {
            wrapper: createWrapper(client),
        });

        await Promise.resolve();
        expect(mocks.signClaimMessage).not.toHaveBeenCalled();

        mocks.strategyData = {
            code: 0,
            data: {
                canClaim: true,
                claimStrategyStatus: [],
            },
        };
        rerender();

        await waitFor(() => expect(result.current.password).toBe('0xsigned'));
        expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1);
    });

    test('calls signClaimMessage once for claimable non-gasless EVM centralized red packets', async () => {
        const { result } = renderHook(() => useAvailabilityComputed(createPayload(), mockPost), {
            wrapper: createWrapper(client),
        });

        await waitFor(() => expect(result.current.password).toBe('0xsigned'));
        expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1);
    });

    test('does not retry or re-fire on remount when signClaimMessage rejects', async () => {
        mocks.signClaimMessage.mockRejectedValue(new Error('Cannot claim'));
        const payload = createPayload();
        const wrapper = createWrapper(client);

        const first = renderHook(() => useAvailabilityComputed(payload, mockPost), { wrapper });

        await waitFor(() => expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1);

        first.unmount();
        renderHook(() => useAvailabilityComputed(payload, mockPost), { wrapper });

        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1);
    });

    test('still signs locally for decentralized red packets with payload.password even without strategy data', async () => {
        mocks.strategyData = undefined;
        const legacyPayload = createPayload({ password: '0xlocalpassword' });

        const { result } = renderHook(() => useAvailabilityComputed(legacyPayload, mockPost), {
            wrapper: createWrapper(client),
        });

        await waitFor(() => expect(result.current.password).toBe('0xsigned'));
        expect(mocks.signClaimMessage).toHaveBeenCalledTimes(1);
    });
});
