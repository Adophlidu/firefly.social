import { EMPTY_LIST } from '@dimensiondev/constants';
import { NetworkType } from '@dimensiondev/enums';
import { solana } from '@dimensiondev/web3/chains/sol';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { type QueryObserverResult, type RefetchOptions, useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { useCallback } from 'react';
import { mainnet } from 'viem/chains';

import { useAvailability } from '#/components/RedPacket/hooks/useAvailability.js';
import { useCheckSponsorableGasFee } from '#/components/RedPacket/hooks/useCheckSponsorableGasFee.js';
import { useClaimStrategyStatus } from '#/components/RedPacket/hooks/useClaimStrategyStatus.js';
import { useParseRedPacket } from '#/components/RedPacket/hooks/useParseRedPacket.js';
import { getNetworkTypeFromRpPayload } from '#/helpers/getNetworkTypeFromRpPayload.js';
import { usePrivyAppkitAccountByNetwork } from '#/hooks/appkit/usePrivyAppkitAccountByNetwork.js';
import { useChainContext } from '#/hooks/useChainContext.js';
import { signClaimMessage } from '#/providers/ethereum/signClaimMessage.js';
import { type RedPacketJSONPayload, RedPacketStatus } from '#/providers/types/FireflyRedPacket.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface RedPacketAvailability {
    token_address?: string;
    balance: string;
    total: string;
    claimed: string;
    expired: boolean;
    claimed_amount: string;
    isEmpty?: boolean;
    isClaimed?: boolean;
    hasShares?: boolean;
    isRefunded?: boolean;
}

interface AvailabilityComputed {
    parsedChainId: number;
    isEmpty: boolean;
    isClaimed: boolean;
    isExpired: boolean;
    isBlacklist?: boolean;
    isSponsorable: boolean;
    availability: RedPacketAvailability | null | undefined;
    checkAvailability: (options?: RefetchOptions) => Promise<unknown>;
    payload?: RedPacketJSONPayload;
    claimStrategyStatus: unknown;
    checkingClaimStatus: boolean;
    recheckClaimStatus: () => Promise<boolean | undefined>;
    password: string | undefined;
    checkStrategyData?: unknown;
    computed: {
        canClaim: boolean;
        canRefund: boolean;
        canSend?: boolean;
        isPasswordValid?: boolean;
        listOfStatus: RedPacketStatus[];
    };
}

/**
 * Fetch the red packet info from the chain
 * @param payload
 */
export function useAvailabilityComputed(payload: RedPacketJSONPayload, post: Post): AvailabilityComputed {
    const payloadChainId = payload.token?.chainId as number | undefined;
    const networkType = getNetworkTypeFromRpPayload(payload);
    const appkitAccount = usePrivyAppkitAccountByNetwork(networkType);
    const account = appkitAccount.account?.address || '';
    const { account: connectedAccount } = useChainContext({ networkType });

    const { data: availability, refetch: recheckAvailability } = useAvailability(payload);

    const { parsed, isLoading: isParsing } = useParseRedPacket(account, post);

    const chainId = payloadChainId ?? (networkType === NetworkType.Ethereum ? mainnet.id : solana.id);
    const checkAvailability = recheckAvailability as (
        options?: RefetchOptions,
    ) => Promise<QueryObserverResult<typeof availability>>;

    const signedMessage = 'privateKey' in payload ? payload.privateKey : payload.password;
    const { data, refetch, isFetching, isLoading } = useClaimStrategyStatus(
        payload,
        post.source,
        account,
        !signedMessage,
    );

    const recheckClaimStatus = useCallback(async () => {
        const { data } = await refetch();
        return data?.data?.canClaim;
    }, [refetch]);

    const { data: isSponsorable = false, isPending: isSponsorablePending } = useCheckSponsorableGasFee(
        payloadChainId,
        account,
        networkType === NetworkType.Ethereum,
    );

    const redpacket = parsed?.redpacket;
    const canSignLocally = Boolean(signedMessage) || payload.contract_version <= 3;
    const isContractClaimable = Boolean(
        availability &&
        availability.balance !== '0' &&
        !availability.expired &&
        !redpacket?.isClaimed &&
        !redpacket?.isFireflyClaimed &&
        !redpacket?.isBlacklist,
    );
    // Centralized red packets call POST /v1/redpacket/claim, which only serves EVM gas estimation here
    // and rejects with 400 when strategy checks fail; gate it until the packet is actually claimable.
    const shouldFetchSignedMessage =
        Boolean(account) &&
        (canSignLocally ||
            (networkType === NetworkType.Ethereum &&
                isContractClaimable &&
                !isParsing &&
                parsed !== undefined &&
                data?.data?.canClaim === true &&
                !isSponsorablePending &&
                !isSponsorable));

    const { data: password } = useQuery({
        enabled: shouldFetchSignedMessage,
        retry: false,
        retryOnMount: false,
        // rpid, not the payload: it carries the claim privateKey/password.
        queryKey: ['red-packet', 'signed-message', account?.toLowerCase(), post.source, payload.rpid],
        queryFn: async () => {
            const signed = await signClaimMessage({
                account,
                contextChainId: chainId,
                source: post.source,
                payload,
            });
            return signed?.signedMessage ?? null;
        },
    });
    if (!availability || (!payload.password && !data))
        return {
            parsedChainId: chainId,
            isEmpty: !!redpacket?.isEmpty,
            isClaimed: !!redpacket?.isClaimed || !!redpacket?.isFireflyClaimed,
            isExpired: !!redpacket?.isExpired,
            isBlacklist: !!redpacket?.isBlacklist,
            isSponsorable,
            availability,
            checkAvailability,
            payload,
            claimStrategyStatus: null,
            checkingClaimStatus: isFetching,
            recheckClaimStatus,
            password: password ?? undefined,
            checkStrategyData: {
                data,
                refetch,
                isFetching,
                isLoading,
            },
            computed: {
                canClaim: !!data?.data?.canClaim,
                canRefund: false,
                listOfStatus: EMPTY_LIST as RedPacketStatus[],
            },
        };
    const isEmpty = availability.balance === '0';
    const isExpired = availability.expired;
    const isClaimed = !!(redpacket?.isClaimed || redpacket?.isFireflyClaimed);
    const isRefunded = isEmpty && availability.claimed < availability.total;
    const isCreator = isSameAddress(payload?.sender.address ?? '', connectedAccount);
    const isPasswordValid = !!(password && password !== 'PASSWORD INVALID');
    // For a central RedPacket, we don't need to check about if the password is valid
    const canClaimByContract = !isExpired && !isEmpty && !isClaimed;
    const canClaim = payload.password ? canClaimByContract && isPasswordValid : canClaimByContract;

    return {
        parsedChainId: chainId,
        isClaimed,
        isEmpty,
        isSponsorable,
        isExpired,
        isBlacklist: redpacket?.isBlacklist,
        availability,
        checkAvailability,
        claimStrategyStatus: data?.data,
        recheckClaimStatus,
        checkingClaimStatus: isFetching,
        password: password ?? undefined,
        computed: {
            canClaim,
            canRefund: isExpired && !isEmpty && isCreator,
            canSend: !isEmpty && !isExpired && !isRefunded && isCreator,
            isPasswordValid,
            listOfStatus: compact([
                isClaimed ? RedPacketStatus.claimed : undefined,
                isEmpty ? RedPacketStatus.empty : undefined,
                isRefunded ? isCreator && RedPacketStatus.refunded : undefined,
                isExpired ? RedPacketStatus.expired : undefined,
            ]),
        },
    };
}
