interface ExecutePerpsCloseAllOptions {
    closePositions: () => Promise<void>;
    cancelReduceOnlyOrders?: () => Promise<void>;
}

export class PerpsPartialSuccessError extends Error {}

export async function executePerpsCloseAll({ closePositions, cancelReduceOnlyOrders }: ExecutePerpsCloseAllOptions) {
    await closePositions();

    if (!cancelReduceOnlyOrders) return;

    try {
        await cancelReduceOnlyOrders();
    } catch (cause) {
        throw new PerpsPartialSuccessError(
            'Position closes were submitted, but some reduce-only orders could not be canceled. Review your open orders.',
            { cause },
        );
    }
}
