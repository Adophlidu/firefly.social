import { Source } from '@dimensiondev/enums';
import { LENS_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { useQuery } from '@tanstack/react-query';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { fetchLensAccountBalances } from '#/providers/lens/lensAccountReadApi.js';
import { lensSessionClientHolder } from '#/providers/lens/LensSessionClientHolder.js';

export function useTokenBalanceForLoggedInLensProfile(tokenAddress?: string, enabled = true) {
    const profile = useCurrentProfile(Source.Lens);

    return useQuery({
        queryKey: ['token-balance', Source.Lens, profile?.profileId, tokenAddress?.toLowerCase()],
        enabled: !!profile?.profileId && !!tokenAddress && enabled,
        queryFn: async () => {
            if (!lensSessionClientHolder.sessionClient || !tokenAddress) return;

            const address = safeEvmAddress(tokenAddress);
            const isNative = address.toLowerCase() === LENS_NATIVE_TOKEN_ADDRESS;
            const balances = await fetchLensAccountBalances(isNative ? [] : [address], isNative);
            const balance = balances.find((entry) => {
                switch (entry.__typename) {
                    case 'NativeAmount':
                    case 'NativeBalanceError':
                        return isNative;
                    case 'Erc20Amount':
                        return !isNative && entry.asset.contract.address.toLowerCase() === address.toLowerCase();
                    case 'Erc20BalanceError':
                        return !isNative && entry.token.toLowerCase() === address.toLowerCase();
                    default:
                        return false;
                }
            });

            if (!balance) throw new Error(`No Lens balance returned for ${address}`);
            if (balance.__typename === 'Erc20BalanceError' || balance.__typename === 'NativeBalanceError') {
                throw new Error(balance.reason);
            }
            if (balance.__typename === 'Erc20Amount' || balance.__typename === 'NativeAmount') {
                return Number.parseFloat(balance.value);
            }
            throw new Error(`Unexpected Lens balance result for ${address}`);
        },
    });
}
