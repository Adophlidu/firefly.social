import type { QueryClient } from '@tanstack/react-query';

// Balance queries sit in a 30s staleTime window with no interval, so a deep-link
// entry (copy trade, token detail) into the long-lived wallet iframe must
// invalidate them or the panel keeps serving cached pre-swap balances.
export function invalidateSwapBalances(queryClient: QueryClient) {
    queryClient.invalidateQueries({ queryKey: ['swap-user-tokens'] });
    queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] });
    queryClient.invalidateQueries({ queryKey: ['swap-panel-balances'] });
}
