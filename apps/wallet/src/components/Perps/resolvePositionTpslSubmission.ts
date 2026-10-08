import { isValidSize } from '@dimensiondev/perps-core';
import { canonicalizePerpsPrice } from '@dimensiondev/perps-core/utils';

interface ExistingTriggerOrder {
    oid: number;
    triggerPx: string;
}

export interface PositionTpslSideInput {
    /** The resting position TP or SL, when the position already has one. */
    existing?: ExistingTriggerOrder;
    /** Whether the drawer was opened to replace the existing order (a prefilled price was passed in). */
    replace: boolean;
    /** The price currently shown in the input. */
    price: string;
}

export interface PositionTpslSubmission {
    tpPrice?: string;
    slPrice?: string;
    /** Resting orders to cancel before placing the new ones. */
    cancelOrderIds: number[];
    canSubmit: boolean;
}

function resolveSide({ existing, replace, price }: PositionTpslSideInput, szDecimals: number) {
    if (!isValidSize(price)) return { price: undefined, cancelOrderId: undefined };
    if (!existing) return { price, cancelOrderId: undefined };
    if (!replace) return { price: undefined, cancelOrderId: undefined };
    const isUnchanged =
        canonicalizePerpsPrice(price, szDecimals) === canonicalizePerpsPrice(existing.triggerPx, szDecimals);
    if (isUnchanged) return { price: undefined, cancelOrderId: undefined };
    return { price, cancelOrderId: existing.oid };
}

/**
 * Decide which position TP/SL orders to place and which resting ones to cancel first.
 * A side with an existing order is left alone unless the drawer was opened to replace it
 * and the new price differs; a replaced side is cancelled and re-placed at the new price.
 */
export function resolvePositionTpslSubmission({
    tp,
    sl,
    szDecimals,
}: {
    tp: PositionTpslSideInput;
    sl: PositionTpslSideInput;
    szDecimals: number;
}): PositionTpslSubmission {
    const tpResult = resolveSide(tp, szDecimals);
    const slResult = resolveSide(sl, szDecimals);
    const cancelOrderIds = [tpResult.cancelOrderId, slResult.cancelOrderId].filter(
        (oid): oid is number => oid !== undefined,
    );
    return {
        tpPrice: tpResult.price,
        slPrice: slResult.price,
        cancelOrderIds,
        canSubmit: tpResult.price !== undefined || slResult.price !== undefined,
    };
}
