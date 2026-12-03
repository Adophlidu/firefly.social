import { NetworkType } from '@dimensiondev/enums';
import { useEffect, useMemo } from 'react';

import { useTipsSenderAddress } from '#/components/Tips/hooks/useTipsSenderAddress.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { pickDefaultTipToken } from '#/helpers/tipsFlow.js';
import { useEvmTokens } from '#/hooks/useEvmTokens.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { useSolanaTokens } from '#/hooks/useSolanaTokens.js';
import { useTipsStore } from '#/store/useTipsStore.js';

/**
 * Fills in the tip token while none is chosen, so the form opens ready to send.
 * Runs again after the recipient moves to another network, which clears the token.
 */
export function useDefaultTipToken() {
    const { recipient, token, update } = useTipsStore();
    const networkType = recipient?.networkType;
    const { address, loading: addressLoading } = useTipsSenderAddress(networkType);

    const isSolana = networkType === NetworkType.Solana;
    const evm = useEvmTokens(isSolana ? undefined : address);
    const solana = useSolanaTokens(isSolana ? address : undefined);
    const { hiddenKeys } = useHiddenTokens();

    const tokens = isSolana ? solana.data : evm.tokens;
    const tokensLoading = !!address && (isSolana ? solana.isLoading : evm.isLoading);

    const defaultToken = useMemo(() => {
        if (!address || tokensLoading || !tokens) return null;
        return pickDefaultTipToken(tokens.filter((item) => !hiddenKeys.has(getHiddenTokenKey(item.chainId, item.id))));
    }, [address, tokens, tokensLoading, hiddenKeys]);

    useEffect(() => {
        if (token || !defaultToken) return;
        update({ token: defaultToken });
    }, [token, defaultToken, update]);

    return { isLoading: !token && (addressLoading || tokensLoading || !!defaultToken) };
}
