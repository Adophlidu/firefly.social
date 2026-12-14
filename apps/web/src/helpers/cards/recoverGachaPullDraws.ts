import type {
    GachaPullDraw,
    RenaissCollectible,
    RenaissUserPull,
    RenaissUserPullDraw,
} from '@dimensiondev/renaiss/types';

/** The draw keys of the pull history right before a pull, so the pull it made can be told apart. */
export interface GachaPullHistorySnapshot {
    /** `getUserPullDrawKey` of the draws seen before the pull. */
    keys: string[];
    /** Milliseconds when the snapshot was taken, i.e. when the pull started. */
    takenAt: number;
}

/** What is known about the submitted pull, to find its row in the pull history. */
export interface GachaPullHistoryMatch {
    /** The v2 `permitFundTxHash` the session events carried; the surest match. */
    permitFundTxHash?: string | null;
    /** The card pack uuid of the prepared pull (`unsignedPullPayload.packId`). */
    packId?: string | null;
    quantity: number;
}

/** Pulls up to this much older than the pull start still count (clock skew between us and the chain). */
const CLOCK_SKEW_MS = 120_000;

/** Stable key of a pull-history draw, `null` when it has no id at all. */
export function getUserPullDrawKey(draw: Pick<RenaissUserPullDraw, 'settlementId' | 'tokenId'>) {
    return draw.settlementId || draw.tokenId || null;
}

function getPullDrawKeys(pull: RenaissUserPull) {
    return (pull.draws ?? []).map(getUserPullDrawKey).filter((key): key is string => !!key);
}

function toTime(pull: RenaissUserPull) {
    const value = pull.pulledAt ? Date.parse(pull.pulledAt) : Number.NaN;
    return Number.isFinite(value) ? value : null;
}

export function createGachaPullHistorySnapshot(
    pulls: RenaissUserPull[] | null | undefined,
    now = Date.now(),
): GachaPullHistorySnapshot {
    return { keys: [...new Set((pulls ?? []).flatMap(getPullDrawKeys))], takenAt: now };
}

/**
 * The pull-history row of the submitted pull, or `null` while it is not listed. A row with the
 * pull's `permitFundTxHash` wins; a row with another hash never matches. Otherwise a row matches
 * when it was pulled no earlier than the pull start minus the clock skew (a row without a parseable
 * `pulledAt` counts), its `packId` and `numOfTokens` agree where both sides know them, and it has a
 * draw the snapshot did not; the oldest such row wins (the feed is newest first).
 */
export function findGachaPullInHistory(
    pulls: RenaissUserPull[],
    snapshot: GachaPullHistorySnapshot,
    match: GachaPullHistoryMatch,
): RenaissUserPull | null {
    const hash = match.permitFundTxHash?.toLowerCase();
    if (hash) {
        const exact = pulls.find((pull) => pull.permitFundTxHash?.toLowerCase() === hash);
        if (exact) return exact;
    }

    const known = new Set(snapshot.keys);
    const since = snapshot.takenAt - CLOCK_SKEW_MS;
    const candidates = pulls.filter((pull) => {
        if (hash && pull.permitFundTxHash) return false;
        const time = toTime(pull);
        if (time !== null && time < since) return false;
        if (match.packId && pull.packId && pull.packId !== match.packId) return false;
        if (typeof pull.numOfTokens === 'number' && pull.numOfTokens !== match.quantity) return false;
        return getPullDrawKeys(pull).some((key) => !known.has(key));
    });
    return candidates.at(-1) ?? null;
}

/** The draws of a pull-history row, once each by `getUserPullDrawKey` (draws without an id are dropped). */
export function getUserPullDraws(pull: RenaissUserPull): RenaissUserPullDraw[] {
    const seen = new Set<string>();
    return (pull.draws ?? []).filter((draw) => {
        const key = getUserPullDrawKey(draw);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

/** Whether a pull-history draw lacks the name or the image the result modal shows. */
export function needsUserPullDrawDetail(draw: RenaissUserPullDraw) {
    return !draw.name || !draw.frontImageUrl;
}

/**
 * A draw rebuilt from a pull-history draw. The backend's enriched `name` / `tier` / `frontImageUrl`
 * win; the card detail fills what is missing and adds the set, number and back image.
 */
export function userPullDrawToDraw(
    draw: RenaissUserPullDraw,
    collectible?: Pick<RenaissCollectible, 'name' | 'setName' | 'cardNumber' | 'frontImageUrl' | 'backImageUrl'> | null,
): GachaPullDraw {
    return {
        tokenId: draw.tokenId || null,
        checkoutId: null,
        settlementId: draw.settlementId || null,
        name: draw.name || collectible?.name || null,
        cardNumber: collectible?.cardNumber ?? null,
        setName: collectible?.setName ?? null,
        tier: draw.tier || null,
        frontImageUrl: draw.frontImageUrl || collectible?.frontImageUrl || null,
        backImageUrl: collectible?.backImageUrl ?? null,
    };
}
