import type { LegResult, LegRole } from '#/helpers/transfer/accounts/types.js';

/** The slice of an existing fund hook's mutation (`useAddFunds`, `useDepositToHyperliquid`, ...) a leg needs. */
interface FundHookMutation<TVariables> {
    mutate(variables: TVariables | void, options?: { onSuccess?: () => void }): void;
    mutateAsync(variables: TVariables | void): Promise<unknown>;
}

/**
 * Runs an existing fund hook as a leg. On its own the hook owns the outcome (its toasts, navigation
 * and errors), so the leg is handed off; inside a composite the caller awaits it, passing `variables`
 * when the hook takes any.
 */
export async function runFundHookLeg<TVariables = void>(
    mutation: FundHookMutation<TVariables>,
    role: LegRole,
    onSuccess?: () => void,
    variables?: TVariables,
): Promise<LegResult> {
    if (role === 'single') {
        if (onSuccess) mutation.mutate(undefined, { onSuccess });
        else mutation.mutate();
        return { status: 'handed-off' };
    }
    if (variables === undefined) await mutation.mutateAsync();
    else await mutation.mutateAsync(variables);
    return { status: 'success' };
}
