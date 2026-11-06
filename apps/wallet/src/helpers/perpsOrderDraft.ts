import type { ComputeMethod } from '@dimensiondev/perps-core';
import BigNumber from 'bignumber.js';

const PERPS_ORDER_DRAFT_KEY = 'firefly:perps-order-draft';
/** A deposit that takes longer than this no longer restores the form. */
const PERPS_ORDER_DRAFT_TTL = 30 * 60 * 1000;
/** How long the form waits for a submitted deposit to land before offering another one. */
const PERPS_DEPOSIT_WAIT = 3 * 60 * 1000;

/** What the user set on the order form; leverage and margin mode live on the account. */
export interface PerpsOrderDraft {
    direction: 'buy' | 'sell';
    sizeInput: string;
    sizeUnit: 'USDC' | 'coin';
    sizePercentage: number;
    orderType: 'market' | 'limit';
    limitPrice: string;
    reduceOnly: boolean;
    hasTpSl: boolean;
    takeProfitPrice: string;
    stopLossPrice: string;
    tpSlMethod: ComputeMethod;
}

/** One opening of the order form: a new intent from the host carries a new `openId`, so it starts clean. */
interface PerpsOrderDraftTarget {
    coin: string;
    openId?: string;
}

/** A restored draft, plus the deposit it is waiting on when one was submitted. */
interface RestoredPerpsOrderDraft extends PerpsOrderDraft {
    availableBeforeDeposit?: string;
    depositedAt?: number;
}

interface StoredPerpsOrderDraft extends PerpsOrderDraft, PerpsOrderDraftTarget {
    availableBeforeDeposit?: string;
    savedAt: number;
    /** `left`: on the deposit page. `returned`: backed out. `deposited`: the deposit went through. */
    stage: 'left' | 'returned' | 'deposited';
    depositedAt?: number;
}

function getStorage() {
    try {
        return typeof window === 'undefined' ? null : window.sessionStorage;
    } catch {
        return null;
    }
}

function readStoredDraft(now: number): Partial<StoredPerpsOrderDraft> | null {
    try {
        const raw = getStorage()?.getItem(PERPS_ORDER_DRAFT_KEY);
        if (!raw) return null;
        const stored = JSON.parse(raw) as Partial<StoredPerpsOrderDraft>;
        if (typeof stored.savedAt !== 'number' || now - stored.savedAt > PERPS_ORDER_DRAFT_TTL) return null;
        return stored;
    } catch {
        return null;
    }
}

function writeStoredDraft(stored: Partial<StoredPerpsOrderDraft>) {
    try {
        getStorage()?.setItem(PERPS_ORDER_DRAFT_KEY, JSON.stringify(stored));
    } catch {
        // Storage full or blocked: the form simply starts empty after the deposit.
    }
}

/** Kept before leaving for a deposit, which navigates away and may remount the page after the account switch. */
export function savePerpsOrderDraft(
    target: PerpsOrderDraftTarget,
    draft: PerpsOrderDraft,
    availableBeforeDeposit: string | undefined,
    now = Date.now(),
) {
    writeStoredDraft({ ...draft, ...target, availableBeforeDeposit, savedAt: now, stage: 'left' });
}

/** The saved draft for this opening of the form, if it is fresh. Does not clear it. */
export function readPerpsOrderDraft(target: PerpsOrderDraftTarget, now = Date.now()): RestoredPerpsOrderDraft | null {
    const stored = readStoredDraft(now);
    if (!stored || stored.coin !== target.coin || stored.openId !== target.openId) return null;
    if (stored.direction !== 'buy' && stored.direction !== 'sell') return null;
    if (typeof stored.sizeInput !== 'string' || typeof stored.limitPrice !== 'string') return null;
    return {
        direction: stored.direction,
        sizeInput: stored.sizeInput,
        sizeUnit: stored.sizeUnit === 'coin' ? 'coin' : 'USDC',
        sizePercentage: typeof stored.sizePercentage === 'number' ? stored.sizePercentage : 0,
        orderType: stored.orderType === 'limit' ? 'limit' : 'market',
        limitPrice: stored.limitPrice,
        reduceOnly: stored.reduceOnly === true,
        hasTpSl: stored.hasTpSl === true,
        takeProfitPrice: typeof stored.takeProfitPrice === 'string' ? stored.takeProfitPrice : '',
        stopLossPrice: typeof stored.stopLossPrice === 'string' ? stored.stopLossPrice : '',
        tpSlMethod: stored.tpSlMethod === 'ratio' ? 'ratio' : 'usd',
        availableBeforeDeposit: stored.availableBeforeDeposit,
        depositedAt: stored.depositedAt,
    };
}

/** The form is back on screen, so a later deposit from elsewhere no longer belongs to it. */
export function markPerpsOrderDraftReturned(now = Date.now()) {
    const stored = readStoredDraft(now);
    if (stored?.stage === 'left') writeStoredDraft({ ...stored, stage: 'returned' });
}

/** Records a finished deposit; true when it was started from the order form, which should reopen. */
export function markPerpsOrderDraftDeposited(now = Date.now()) {
    const stored = readStoredDraft(now);
    if (stored?.stage !== 'left') return false;
    writeStoredDraft({ ...stored, stage: 'deposited', depositedAt: now });
    return true;
}

/** When the form stops waiting for this deposit. */
export function getPerpsDepositWaitDeadline(depositedAt: number) {
    return depositedAt + PERPS_DEPOSIT_WAIT;
}

export function clearPerpsOrderDraft() {
    try {
        getStorage()?.removeItem(PERPS_ORDER_DRAFT_KEY);
    } catch {
        // nothing to clear
    }
}

/** How much more margin the order needs, or null when the available balance covers it. */
export function getPerpsMarginShortfall(marginRequired: BigNumber, available: string | undefined): BigNumber | null {
    if (available === undefined || !marginRequired.isFinite()) return null;
    const has = BigNumber.max(new BigNumber(available), 0);
    if (!has.isFinite() || marginRequired.lte(has)) return null;
    return marginRequired.minus(has);
}
