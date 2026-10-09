import type { LegResult, LegRole } from '#/helpers/transfer/accounts/types.js';

/** The slice of an existing fund hook's mutation (`useAddFunds`, `useDepositToHyperliquid`, ...) a leg needs. */
interface FundHookMutation {
    mutate(variables: void, options?: { onSuccess?: () => void }): void;
    mutateAsync(variables: void): Promise<unknown>;
}

/**
 * Runs an existing fund hook as a leg. On its own the hook owns the outcome (its toasts, navigation
 * and errors), so the leg is handed off; inside a composite the caller awaits it.
 */
export async function runFundHookLeg(
    mutation: FundHookMutation,
    role: LegRole,
    onSuccess?: () => void,
): Promise<LegResult> {
    if (role === 'single') {
        if (onSuccess) mutation.mutate(undefined, { onSuccess });
        else mutation.mutate();
        return { status: 'handed-off' };
    }
    await mutation.mutateAsync();
    return { status: 'success' };
}
