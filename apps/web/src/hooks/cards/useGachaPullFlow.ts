import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import type {
    CardPackTier,
    GachaPullDraw,
    GachaPullResult,
    GachaPullSession,
    RenaissAccount,
    RenaissUserPullDraw,
} from '@dimensiondev/renaiss/types';
import { delay } from '@dimensiondev/utils/delay';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FireflyApiDataError } from '#/constants/error.js';
import { activateAppModals } from '#/controllers/activateAppModals.js';
import { openAndWaitForCloseGachaResultModal } from '#/controllers/openGachaResultModal.js';
import {
    getRenaissErrorCode,
    getRenaissErrorMessage,
    isCardPackNotFoundError,
    isGachaPullPendingError,
    isInsufficientBalanceError,
    isSubmittedPullPendingError,
} from '#/helpers/cards/getRenaissErrorMessage.js';
import {
    findGachaPullEventError,
    GachaPullResultError,
    GachaPullSessionError,
    getGachaPullPermitFundTxHash,
    parseGachaPullEvents,
} from '#/helpers/cards/parseGachaPullEvents.js';
import {
    createGachaPullHistorySnapshot,
    findGachaPullInHistory,
    type GachaPullHistoryMatch,
    type GachaPullHistorySnapshot,
    getUserPullDraws,
    needsUserPullDrawDetail,
    userPullDrawToDraw,
} from '#/helpers/cards/recoverGachaPullDraws.js';
import { confettiWithRealistic } from '#/helpers/confetti.js';
import { enqueueErrorMessage, enqueueInfoMessage } from '#/helpers/enqueueMessage.js';
import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { getCard } from '#/providers/firefly/cards/getCard.js';
import { getGachaPullSession } from '#/providers/firefly/cards/getGachaPullSession.js';
import { getUserPullHistory } from '#/providers/firefly/cards/getUserPullHistory.js';
import { prepareGachaPull } from '#/providers/firefly/cards/prepareGachaPull.js';
import { startGachaPull } from '#/providers/firefly/cards/startGachaPull.js';
import { withWalletPinCode } from '#/providers/firefly/cards/withWalletPinCode.js';
import { captureCardsEvent } from '#/providers/telemetry/captureCardsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import {
    type GachaFlowPack,
    type GachaPullPhase,
    isGachaFlowPulling,
    useGachaFlowStore,
} from '#/store/useGachaFlowStore.js';

export type { GachaPullPhase } from '#/store/useGachaFlowStore.js';

/** A submitted pull's session is read this often … */
export const GACHA_SESSION_POLL_INTERVAL = 1_000;
/** … for at most this long; a session still unsettled then is reconciled through the pull history. */
export const GACHA_SESSION_POLL_TIMEOUT = 3 * 60 * 1_000;

/** After a pull with an unknown outcome, the account's pull history is read this often … */
export const GACHA_RECOVERY_POLL_INTERVAL = 5_000;
/** … for at most this long before the "may still be processing" toast. */
export const GACHA_RECOVERY_POLL_TIMEOUT = 60_000;

/** Pull-history rows read per page (one row per multi-pull; the backend allows up to 100). */
const PULL_HISTORY_PAGE_LIMIT = 20;

type CardsQueryName = 'offers' | 'myCards' | 'funding' | 'activities';
const ALL_CARDS_QUERIES: CardsQueryName[] = ['offers', 'myCards', 'funding', 'activities'];

export interface UseGachaPullFlowOptions {
    pack: GachaFlowPack;
    quantity: GachaQuantity;
}

export interface GachaPullFlow {
    phase: GachaPullPhase;
    /** `0` while the pull session is pending or opening; `quantity` once the result is in. */
    progress: number;
    result: GachaPullResult | null;
    error: unknown;
    /** A pull is being set up, sent, recovered or animated. */
    isPulling: boolean;
    /** Ensures the Cards account, pulls, then shows the rip animation and the result modal. */
    startPull: () => Promise<void>;
    /** Skips the rip animation; only acts once the result is in. */
    skipVideo: () => void;
    /** The rip animation ended; reveals the result now or as soon as it arrives. */
    finishVideo: () => void;
    /** Back to idle after the result modal closed; refreshes the Cards queries. */
    closeResult: () => void;
    /** Closes the result and pulls again with the same pack and quantity. */
    ripAgain: () => void;
}

interface GachaFlowDeps {
    queryClient: QueryClient;
    ensureAccount: () => Promise<RenaissAccount>;
    resetAccount: () => void;
}

interface StartGachaPullOptions extends UseGachaPullFlowOptions {
    isReady: boolean;
    accountAddress: string | null;
}

/** The dependencies of the last start; "rip again" reuses them after the pack page is gone. */
let flowDeps: GachaFlowDeps | null = null;

const getFlow = () => useGachaFlowStore.getState();
const isCurrentRun = (runId: number) => getFlow().runId === runId;

/** The rarest tier among the draws by the pack's tier order (higher is rarer), else the first draw's. */
function getRarestTier(draws: GachaPullDraw[], tiers: CardPackTier[] | undefined) {
    const ranks = new Map((tiers ?? []).map((tier) => [normalizeTier(tier.name), tier.tier]));
    let rarest = draws[0]?.tier ?? null;
    let rarestRank = Number.NEGATIVE_INFINITY;
    for (const draw of draws) {
        const rank = ranks.get(normalizeTier(draw.tier));
        if (rank !== undefined && rank > rarestRank) {
            rarest = draw.tier;
            rarestRank = rank;
        }
    }

    return rarest ?? 'unknown';
}

/** Fire-and-forget: the reveal never waits on these. */
function refreshCardsQueries(names: CardsQueryName[]) {
    const { accountAddress } = getFlow();
    if (!accountAddress || !flowDeps) return;
    const { queryClient } = flowDeps;
    for (const name of names) {
        void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS[name](accountAddress) });
    }
}

async function takePullHistorySnapshot(safe: string): Promise<GachaPullHistorySnapshot> {
    const takenAt = Date.now();
    try {
        const response = await getUserPullHistory(safe, { limit: PULL_HISTORY_PAGE_LIMIT });
        return createGachaPullHistorySnapshot(response?.pulls, takenAt);
    } catch {
        // Without a snapshot, the pull is matched by its time, pack and size instead.
        return createGachaPullHistorySnapshot(null, takenAt);
    }
}

/** A pull-history draw as a result draw; the card detail fills a missing name or image, best effort. */
async function toResultDraw(draw: RenaissUserPullDraw) {
    const detail = draw.tokenId && needsUserPullDrawDetail(draw) ? await getCard(draw.tokenId).catch(() => null) : null;
    return userPullDrawToDraw(draw, detail?.collectible);
}

/**
 * Polls the account's pull history for the row of the submitted pull; never re-sends the pull. The
 * backend enriches the draws with the card's name, tier and image when it can; the card detail is
 * the fallback.
 */
async function recoverDraws(
    runId: number,
    safe: string,
    snapshot: GachaPullHistorySnapshot,
    match: GachaPullHistoryMatch,
) {
    const deadline = Date.now() + GACHA_RECOVERY_POLL_TIMEOUT;
    let found: RenaissUserPullDraw[] = [];

    while (Date.now() < deadline) {
        await delay(GACHA_RECOVERY_POLL_INTERVAL);
        if (!isCurrentRun(runId)) return [];

        try {
            const response = await getUserPullHistory(safe, { limit: PULL_HISTORY_PAGE_LIMIT });
            const pull = findGachaPullInHistory(response?.pulls ?? [], snapshot, match);
            found = pull ? getUserPullDraws(pull) : [];
            if (found.length >= match.quantity) break;
        } catch {
            // Keep polling until the deadline.
        }
    }

    return Promise.all(found.slice(0, match.quantity).map(toResultDraw));
}

/**
 * Polls the pull session every second until it is `resolved` (returned) or `failed` (thrown as a
 * `GachaPullSessionError`), and throws a pending `session_timeout` when it has not settled after
 * `GACHA_SESSION_POLL_TIMEOUT`. Read errors (a dropped connection, a session not visible yet) only
 * mean "keep polling". Resolves `null` once the run is superseded.
 */
async function waitForGachaPullSession(
    runId: number,
    sessionId: string,
    onSession: (session: GachaPullSession) => void,
) {
    const deadline = Date.now() + GACHA_SESSION_POLL_TIMEOUT;

    while (Date.now() < deadline) {
        await delay(GACHA_SESSION_POLL_INTERVAL);
        if (!isCurrentRun(runId)) return null;

        let session: GachaPullSession;
        try {
            session = await getGachaPullSession(sessionId);
        } catch {
            continue;
        }

        if (!isCurrentRun(runId)) return null;
        onSession(session);

        if (session.status === 'resolved') return session;
        if (session.status === 'failed') {
            throw new GachaPullSessionError(session.error || 'failed', findGachaPullEventError(session.events ?? []));
        }
    }

    throw new GachaPullSessionError('session_timeout');
}

export function closeGachaResult() {
    refreshCardsQueries(ALL_CARDS_QUERIES);
    getFlow().update({ phase: 'idle', result: null, progress: 0 });
}

export function ripGachaAgain() {
    const { pack, quantity, accountAddress } = getFlow();
    closeGachaResult();
    if (!pack || !flowDeps) return;
    void runGachaPull({ pack, quantity, isReady: !!accountAddress, accountAddress }, flowDeps);
}

/** `celebrate`: fire the confetti here; the rip stage has its own burst and skips it. */
async function revealGachaPull(pull: GachaPullResult, { celebrate }: { celebrate: boolean }) {
    const { phase, pack, quantity, accountAddress } = getFlow();
    if (phase === 'result' || !pack) return;
    getFlow().update({ phase: 'result' });
    if (celebrate) confettiWithRealistic();

    const { action } = await openAndWaitForCloseGachaResultModal({ pack, quantity, draws: pull.draws, accountAddress });
    if (action === 'ripAgain') ripGachaAgain();
    else closeGachaResult();
}

/** The rip animation ended or was skipped; reveals the result now or as soon as it arrives. */
export function finishGachaVideo() {
    getFlow().update({ videoEnded: true });
    const { phase, result } = getFlow();
    if (phase !== 'rip-video' || !result) return;
    void revealGachaPull(result, { celebrate: false });
}

function onPullResult(pull: GachaPullResult, { recovered }: { recovered: boolean }) {
    const { pack, quantity } = getFlow();
    if (!pack) return;

    getFlow().update({ result: pull, progress: quantity, error: null });
    captureCardsEvent(EventId.CARDS_RIP_SUCCESS, {
        slug: pack.slug,
        quantity,
        tier: getRarestTier(pull.draws, pack.tiers),
    });
    // The result modal polls the offers itself; nothing here waits on the refetches.
    refreshCardsQueries(ALL_CARDS_QUERIES);

    const { videoEnded, hostMounted } = getFlow();
    if (!recovered && !videoEnded && hostMounted) {
        getFlow().update({ phase: 'rip-video' });
    } else {
        void revealGachaPull(pull, { celebrate: true });
    }
}

interface PullErrorContext {
    submitted: boolean;
    snapshot: GachaPullHistorySnapshot | null;
    match: GachaPullHistoryMatch;
    /** The pull history was already polled for this pull; do not poll it again. */
    recoveryDone?: boolean;
}

async function handlePullError(
    runId: number,
    caught: unknown,
    { submitted, snapshot, match, recoveryDone }: PullErrorContext,
) {
    if (!isCurrentRun(runId)) return;
    const pending = isGachaPullPendingError(caught) || (submitted && isSubmittedPullPendingError(caught));
    const { accountAddress } = getFlow();

    if (pending && !recoveryDone && accountAddress && snapshot) {
        getFlow().update({ phase: 'recovering' });
        const draws = await recoverDraws(runId, accountAddress, snapshot, match);
        if (!isCurrentRun(runId)) return;
        if (draws.length) {
            onPullResult(
                { draws, txHashes: match.permitFundTxHash ? [match.permitFundTxHash] : [], checkoutId: null },
                { recovered: true },
            );
            return;
        }
    }

    const { pack, quantity } = getFlow();
    getFlow().update({ phase: 'error', error: caught });
    if (pack) {
        captureCardsEvent(EventId.CARDS_RIP_FAILED, { slug: pack.slug, quantity, code: getRenaissErrorCode(caught) });
    }

    if (pending) {
        // Not a failure the user can act on: a neutral toast without the error details.
        enqueueInfoMessage(t`Your pull may still be processing. Check your collection in a moment.`);
        refreshCardsQueries(ALL_CARDS_QUERIES);
        return;
    }
    if (isInsufficientBalanceError(caught)) {
        // The button turns into "Insufficient Balance" (which opens Transfer Tokens → Cards) once funding refreshes.
        enqueueErrorMessage(getRenaissErrorMessage(caught), { error: caught, noReport: true });
        refreshCardsQueries(['funding']);
        return;
    }
    if (isCardPackNotFoundError(caught) && pack && flowDeps) {
        void flowDeps.queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.pack(pack.slug) });
        void flowDeps.queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.packs() });
    }
    enqueueErrorMessage(getRenaissErrorMessage(caught), { error: caught });
}

/**
 * The draws of a resolved session: from its resolved event when that carries them, otherwise from
 * the pull history (the rip animation keeps playing meanwhile). `null` when the history did not
 * list them in time either.
 */
async function getResolvedPullResult(
    runId: number,
    session: GachaPullSession,
    { snapshot, match }: Pick<PullErrorContext, 'snapshot' | 'match'>,
): Promise<GachaPullResult | null> {
    const { accountAddress } = getFlow();
    try {
        return parseGachaPullEvents(session.events ?? [], match.quantity);
    } catch (error) {
        if (!(error instanceof GachaPullResultError) || !accountAddress || !snapshot) throw error;
    }

    const draws = await recoverDraws(runId, accountAddress, snapshot, match);
    if (!draws.length) return null;
    return { draws, txHashes: match.permitFundTxHash ? [match.permitFundTxHash] : [], checkoutId: null };
}

/**
 * The rip flow: account setup → pull-history snapshot → `prepareGachaPull` → `startGachaPull` →
 * session polling (rip animation while pending / opening) → confetti → result modal (whose buyback
 * success modal may ask to rip again). State lives in `useGachaFlowStore`, so the flow outlives the
 * pack page. A submitted pull is never re-sent: when its outcome is unknown the account's pull history
 * is polled for it.
 */
export async function runGachaPull(
    { pack, quantity, isReady, accountAddress }: StartGachaPullOptions,
    deps: GachaFlowDeps,
) {
    const { phase, runId: previousRunId } = getFlow();
    if (phase !== 'idle' && phase !== 'error') return;

    flowDeps = deps;
    const runId = previousRunId + 1;
    getFlow().update({
        runId,
        phase: isReady ? 'authorizing' : 'ensuring-account',
        pack,
        quantity,
        accountAddress,
        progress: 0,
        result: null,
        error: null,
        videoEnded: false,
    });
    // The overlay host lives in the deferred modal cluster; mount it while the pull is prepared.
    void activateAppModals();

    const context: PullErrorContext = { submitted: false, snapshot: null, match: { quantity } };
    try {
        if (!isReady) {
            const account = await deps.ensureAccount();
            getFlow().update({ accountAddress: account.depositAddress ?? accountAddress, phase: 'authorizing' });
        }

        const safe = getFlow().accountAddress;
        // The payment PIN (when the user has one) is asked before the rip overlay goes up: the prompt
        // lives in the wallet panel, which the overlay would cover. A retry after 2653 prepares again:
        // a new nonce, never the same payload twice.
        const { sessionId } = await withWalletPinCode(
            async (privyCodeHash) => {
                getFlow().update({ phase: 'pulling' });
                const [prepared, taken] = await Promise.all([
                    prepareGachaPull({ packSlug: pack.slug, quantity }),
                    safe ? takePullHistorySnapshot(safe) : Promise.resolve(null),
                ]);
                context.snapshot = taken;
                context.match.packId = prepared.unsignedPullPayload?.packId ?? null;
                if (Number(prepared.unsignedPullPayload?.numOfTokens) !== quantity) {
                    throw new FireflyApiDataError('Unexpected pack quantity', undefined, {
                        code: 'UNEXPECTED_PACK_QUANTITY',
                    });
                }

                context.submitted = true;
                return startGachaPull(prepared, privyCodeHash);
            },
            { onRequest: () => getFlow().update({ phase: 'authorizing' }) },
        );
        const session = await waitForGachaPullSession(runId, sessionId, ({ events }) => {
            context.match.permitFundTxHash =
                getGachaPullPermitFundTxHash(events ?? []) ?? context.match.permitFundTxHash;
        });
        if (!session || !isCurrentRun(runId)) return;

        const pull = await getResolvedPullResult(runId, session, context);
        if (!isCurrentRun(runId)) return;
        if (pull) {
            onPullResult(pull, { recovered: false });
            return;
        }
        const missing = new GachaPullResultError('missing', 'The pull resolved without any card.');
        await handlePullError(runId, missing, { ...context, recoveryDone: true });
    } catch (caught) {
        if (caught instanceof UserRejectionError && isCurrentRun(runId)) {
            // The user closed the PIN prompt: nothing was sent, and there is nothing to report.
            getFlow().update({ phase: 'idle' });
            return;
        }
        if (!context.submitted) deps.resetAccount();
        await handlePullError(runId, caught, context);
    }
}

/** The pack page's view of the rip flow; the flow itself keeps running after the page unmounts. */
export function useGachaPullFlow({ pack, quantity }: UseGachaPullFlowOptions): GachaPullFlow {
    const queryClient = useQueryClient();
    const { isReady, accountAddress } = useRenaissAccount();
    const { ensureAccount, reset: resetAccount } = useEnsureRenaissAccount();

    const phase = useGachaFlowStore((state) => state.phase);
    const progress = useGachaFlowStore((state) => state.progress);
    const result = useGachaFlowStore((state) => state.result);
    const error = useGachaFlowStore((state) => state.error);

    // A re-render mid-flow must not restart it; the start reads the latest inputs through a ref.
    const latestRef = useRef({ pack, quantity, isReady, accountAddress });
    useEffect(() => {
        latestRef.current = { pack, quantity, isReady, accountAddress };
    });

    const startPull = useCallback(
        () => runGachaPull({ ...latestRef.current }, { queryClient, ensureAccount, resetAccount }),
        [ensureAccount, queryClient, resetAccount],
    );

    return {
        phase,
        progress,
        result,
        error,
        isPulling: isGachaFlowPulling(phase),
        startPull,
        skipVideo: finishGachaVideo,
        finishVideo: finishGachaVideo,
        closeResult: closeGachaResult,
        ripAgain: ripGachaAgain,
    };
}
