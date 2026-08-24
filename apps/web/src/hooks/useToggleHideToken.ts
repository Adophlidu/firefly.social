import { t } from '@lingui/core/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getHiddenTokenKey, resolveTokenHideItems } from '#/helpers/resolveTokenHoldersTarget.js';
import { HIDDEN_TOKENS_QUERY_KEY, useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { hideTokens, unhideTokens } from '#/providers/firefly/endpoint/tokenUserVisibility.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import type { HiddenTokenListResponse } from '#/providers/types/TokenHolder.js';

type HiddenTokenList = HiddenTokenListResponse['list'];

/**
 * Hide/unhide the current token for the signed-in user. Hiding submits one item
 * per `platform_info` contract so the token disappears on every chain it trades
 * on; per the spec, "hidden" means at least one of those contracts is in the
 * hidden set. The hidden-tokens cache is updated optimistically and rolled back
 * on error.
 */
export function useToggleHideToken(token: CoinGeckoToken, chainId?: number, address?: string) {
    const queryClient = useQueryClient();
    const items = useMemo(() => resolveTokenHideItems(token, chainId, address), [token, chainId, address]);
    const itemKeys = useMemo(() => new Set(items.map((x) => getHiddenTokenKey(x.chain_id, x.address))), [items]);
    const { hiddenKeys } = useHiddenTokens();
    const isHidden = items.some((x) => hiddenKeys.has(getHiddenTokenKey(x.chain_id, x.address)));

    const { isPending, mutate } = useMutation({
        mutationKey: ['toggle-hide-token', token.id, chainId, address],
        mutationFn: async (hide: boolean) => {
            if (!items.length) throw new Error(t`This token cannot be hidden.`);
            // unhide items only carry the identity fields — keep the payload to the API contract
            const result = hide
                ? await hideTokens(items)
                : await unhideTokens(items.map(({ coin_id, chain_id, address }) => ({ coin_id, chain_id, address })));
            if (result !== 'success') throw new Error(hide ? t`Failed to hide token.` : t`Failed to unhide token.`);
        },
        onMutate: async (hide) => {
            if (!items.length || hide === isHidden) return;
            await queryClient.cancelQueries({ queryKey: HIDDEN_TOKENS_QUERY_KEY });
            const previous = queryClient.getQueryData<HiddenTokenList>(HIDDEN_TOKENS_QUERY_KEY);
            const rest = (previous ?? []).filter((x) => !itemKeys.has(getHiddenTokenKey(x.chain_id, x.address)));
            const mutated = hide
                ? [
                      ...rest,
                      ...items.map((x) => ({
                          chain_id: x.chain_id,
                          address: x.address,
                          name: x.name,
                          symbol: x.symbol,
                      })),
                  ]
                : rest;
            queryClient.setQueryData<HiddenTokenList>(HIDDEN_TOKENS_QUERY_KEY, mutated);
            return { previous };
        },
        onError: (error, hide, context) => {
            if (context) queryClient.setQueryData<HiddenTokenList>(HIDDEN_TOKENS_QUERY_KEY, context.previous);
            const fallback = hide ? t`Failed to hide token.` : t`Failed to unhide token.`;
            // the mutationFn sentinel reuses the prefix — appending it would duplicate the text
            const message = error instanceof Error && error.message && error.message !== fallback ? error.message : '';
            enqueueMessageFromError(
                error,
                message
                    ? hide
                        ? t`Failed to hide token. ${message}`
                        : t`Failed to unhide token. ${message}`
                    : fallback,
            );
        },
        onSuccess: (_data, hide) => {
            enqueueSuccessMessage(hide ? t`Token hidden.` : t`Token unhidden.`);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: HIDDEN_TOKENS_QUERY_KEY });
        },
    });

    return { isHidden, isPending, canHide: items.length > 0, toggleHide: () => mutate(!isHidden) };
}
