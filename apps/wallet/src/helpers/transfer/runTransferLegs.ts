import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import type { LegResult, TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import type { SwapToken } from '#/providers/swap/types.js';

export type RunOutcome =
    /** The only leg, or leg B of a composite, ended (`handed-off`: its fund hook owns the rest). */
    | { kind: 'done'; leg: LegResult }
    /** The only leg failed; the account has already told the user why. */
    | { kind: 'failed'; error: unknown }
    /** Leg A did not succeed outright (delayed or pending): its funds are on their way to the Tokens account. */
    | { kind: 'stopped-after-a'; leg: LegResult }
    /** Leg A failed: no money moved, and the account has already told the user why. */
    | { kind: 'a-failed'; error: unknown }
    /** Leg B failed after leg A delivered: the funds sit in the Tokens account. */
    | { kind: 'b-failed'; error: unknown };

interface RunTransferLegsArgs {
    fromId: PortfolioAccount;
    toId: PortfolioAccount;
    from: TransferAccountLegs;
    to: TransferAccountLegs;
    amount: string;
    /** The Tokens pick a leg out of the hub spends. */
    fromToken: SwapToken | null;
    /** A handed-off deposit out of the hub runs this on success. */
    onHubDepositSuccess?: () => void;
    /** Runs between a composite's legs, once leg A delivered. */
    onLegADelivered?: () => void;
}

function missingPrimitive(account: PortfolioAccount, primitive: string) {
    return new Error(`The ${account} account cannot ${primitive}`);
}

/**
 * Runs one Transfer through the hub: Tokens → X deposits, X → Tokens withdraws, and X → Y withdraws
 * to the EOA (in Y's funding token) then deposits from it.
 * Pure orchestration: no React, no toasts; it never rejects.
 */
export async function runTransferLegs({
    fromId,
    toId,
    from,
    to,
    amount,
    fromToken,
    onHubDepositSuccess,
    onLegADelivered,
}: RunTransferLegsArgs): Promise<RunOutcome> {
    if (getTransferAccountDescriptor(fromId).isHub) {
        try {
            if (!to.depositFromEoa) throw missingPrimitive(toId, 'deposit');
            const leg = await to.depositFromEoa({
                amount,
                token: fromToken ?? undefined,
                role: 'single',
                onSuccess: onHubDepositSuccess,
            });
            return { kind: 'done', leg };
        } catch (error) {
            return { kind: 'failed', error };
        }
    }
    if (getTransferAccountDescriptor(toId).isHub) {
        try {
            if (!from.withdrawToEoa) throw missingPrimitive(fromId, 'withdraw');
            return { kind: 'done', leg: await from.withdrawToEoa({ amount, role: 'single' }) };
        } catch (error) {
            return { kind: 'failed', error };
        }
    }

    const funding = getTransferAccountDescriptor(toId).eoaFundingToken;
    // A failed read only loses the baseline: leg B then counts the whole balance as delivered.
    const baseline = await to.readDepositBaseline?.().catch(() => undefined);
    let legA: LegResult;
    try {
        if (!from.withdrawToEoa) throw missingPrimitive(fromId, 'withdraw');
        legA = await from.withdrawToEoa({ amount, destination: funding, role: 'composite-a' });
    } catch (error) {
        return { kind: 'a-failed', error };
    }
    if (legA.status !== 'success') return { kind: 'stopped-after-a', leg: legA };

    onLegADelivered?.();
    try {
        if (!to.depositFromEoa) throw missingPrimitive(toId, 'deposit');
        // A same-token leg B (Perps) clamps its deposit to what leg A delivered; a swap-based
        // leg B still deposits the typed amount (FW-8277).
        return {
            kind: 'done',
            leg: await to.depositFromEoa({
                amount,
                token: funding,
                role: 'composite-b',
                ...(baseline === undefined ? {} : { baseline }),
            }),
        };
    } catch (error) {
        return { kind: 'b-failed', error };
    }
}
