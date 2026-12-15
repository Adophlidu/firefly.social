/// @vitest-environment jsdom
import type {
    CardPack,
    CardPackTier,
    GachaPullSession,
    RenaissUserPull,
    RenaissUserPullDraw,
} from '@dimensiondev/renaiss/types';
import { NetworkError } from '@dimensiondev/utils/error';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FireflyApiDataError } from '#/constants/error.js';
import {
    finishGachaVideo,
    GACHA_RECOVERY_POLL_INTERVAL,
    GACHA_RECOVERY_POLL_TIMEOUT,
    GACHA_SESSION_POLL_INTERVAL,
    GACHA_SESSION_POLL_TIMEOUT,
    useGachaPullFlow,
} from '#/hooks/cards/useGachaPullFlow.js';
import { PinCodeCancelledError } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGachaFlowStore } from '#/store/useGachaFlowStore.js';

import {
    pullSession,
    V2_PERMIT_FUND_TX_HASH,
    V2_STAGE_EVENTS,
    v2Draw,
    v2DrawsResolvedEvent,
    v2PullEvents,
} from '@tests/fixtures/gachaPullStream.js';
import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

const START_TIME = Date.parse('2026-10-13T06:20:00.000Z');

const mocks = vi.hoisted(() => ({
    /** The virtual clock: `delay` advances it at once, so the polling loops need no fake timers. */
    clock: 0,
    prepare: vi.fn(),
    start: vi.fn(),
    session: vi.fn(),
    openResult: vi.fn(),
    confetti: vi.fn(),
    enqueueError: vi.fn(),
    enqueueInfo: vi.fn(),
    capture: vi.fn(),
    ensureAccount: vi.fn(),
    resetAccount: vi.fn(),
    pullHistory: vi.fn(),
    card: vi.fn(),
    activateAppModals: vi.fn(),
    pinHash: vi.fn(),
    account: { isReady: true, accountAddress: '0xsafe' as string | null },
}));

vi.mock('@dimensiondev/utils/delay', () => ({
    delay: async (ms: number) => {
        mocks.clock += ms;
    },
}));
vi.mock('#/providers/firefly/cards/prepareGachaPull.js', () => ({ prepareGachaPull: mocks.prepare }));
vi.mock('#/providers/firefly/cards/startGachaPull.js', () => ({ startGachaPull: mocks.start }));
vi.mock('#/providers/firefly/cards/requestWalletPinCodeHash.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/requestWalletPinCodeHash.js')>()),
    requestWalletPinCodeHash: mocks.pinHash,
}));
vi.mock('#/providers/firefly/cards/getGachaPullSession.js', () => ({ getGachaPullSession: mocks.session }));
vi.mock('#/providers/firefly/cards/getUserPullHistory.js', () => ({ getUserPullHistory: mocks.pullHistory }));
vi.mock('#/providers/firefly/cards/getCard.js', () => ({ getCard: mocks.card }));
vi.mock('#/controllers/activateAppModals.js', () => ({ activateAppModals: mocks.activateAppModals }));
vi.mock('#/controllers/openGachaResultModal.js', () => ({ openAndWaitForCloseGachaResultModal: mocks.openResult }));
vi.mock('#/helpers/confetti.js', () => ({ confettiWithRealistic: mocks.confetti }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage: mocks.enqueueError,
    enqueueInfoMessage: mocks.enqueueInfo,
}));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: mocks.capture }));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => mocks.account }));
vi.mock('#/hooks/cards/useEnsureRenaissAccount.js', () => ({
    useEnsureRenaissAccount: () => ({ ensureAccount: mocks.ensureAccount, reset: mocks.resetAccount }),
}));

const TIERS: CardPackTier[] = [
    { tier: 1, name: 'C', chance: 60 },
    { tier: 2, name: 'B', chance: 30 },
    { tier: 3, name: 'A', chance: 10 },
];

const PACK_ID = '3e8b0000-0000-4000-8000-000000000000';

function makePack(overrides?: Partial<CardPack>): CardPack & { tiers: CardPackTier[] } {
    return {
        id: 'pack-1',
        slug: 'summer',
        name: 'Summer',
        packType: 'v3',
        stage: 'active',
        description: '',
        author: '',
        priceInUsdt: '28000000000000000000',
        expectedValueInUsd: '3000',
        featuredCardFmvInUsd: null,
        packBannerVideoUrl: null,
        gachaMachineVideoUrl: null,
        gachaRippingPackAnimationVideoUrl: null,
        onChainPackId: '0x1',
        vendingMachineAddress: '0x2',
        tiers: TIERS,
        ...overrides,
    };
}

const PREPARED = { permit2TypedData: {}, unsignedPullPayload: { numOfTokens: 1, packId: PACK_ID } };
const SESSION_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

function setup(pack = makePack(), quantity: 1 | 5 | 10 = 1) {
    const client = createTestQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const view = renderHook(() => useGachaPullFlow({ pack, quantity }), {
        wrapper: createQueryClientWrapper(client),
    });
    return { ...view, invalidate };
}

function invalidatedKeys(invalidate: ReturnType<typeof setup>['invalidate']) {
    return invalidate.mock.calls.map(([filters]) => JSON.stringify(filters?.queryKey));
}

/** A pull-history draw the backend enriched. */
function historyDraw(tokenId: string, overrides?: Partial<RenaissUserPullDraw>): RenaissUserPullDraw {
    return {
        settlementId: `0xsettle-${tokenId}`,
        tokenId,
        releaseTxHash: null,
        buybackTxHash: null,
        name: `Card ${tokenId}`,
        tier: 'A',
        frontImageUrl: `https://x/${tokenId}.png`,
        packSlug: 'summer',
        ...overrides,
    };
}

/** A v2 pull-history group, pulled `pulledAt` (ms; now by default). */
function pullRow(hash: string | null, draws: RenaissUserPullDraw[], pulledAt = mocks.clock): RenaissUserPull {
    return {
        permitFundTxHash: hash,
        packId: PACK_ID,
        packName: 'Summer',
        pulledAt: new Date(pulledAt).toISOString(),
        numOfTokens: draws.length,
        buyerWalletAddress: '0xowner',
        status: 'RESOLVED',
        draws,
    };
}

const OLD_ROW = pullRow('0xold', [historyDraw('9')], Date.parse('2026-01-01T00:00:00.000Z'));
const history = (...pulls: RenaissUserPull[]) => ({ pulls, limit: 20, offset: 0, hasMore: false });

/** The session answers `sessions` in order, then keeps answering the last one. */
function scriptSession(...sessions: GachaPullSession[]) {
    let index = 0;
    mocks.session.mockImplementation(async () => sessions[Math.min(index++, sessions.length - 1)]);
}

/** Starts a pull and waits until the flow has settled (revealed, failed or waiting on the video). */
async function startPull(result: ReturnType<typeof setup>['result']) {
    await act(() => result.current.startPull());
}

const PENDING_MESSAGE = 'Your pull may still be processing. Check your collection in a moment.';

beforeEach(() => {
    vi.clearAllMocks();
    mocks.clock = START_TIME;
    vi.spyOn(Date, 'now').mockImplementation(() => mocks.clock);
    useGachaFlowStore.getState().reset();
    useGachaFlowStore.getState().update({ hostMounted: false });
    mocks.account = { isReady: true, accountAddress: '0xsafe' };
    mocks.prepare.mockResolvedValue(PREPARED);
    mocks.start.mockResolvedValue({ sessionId: SESSION_ID, status: 'pending' });
    mocks.pinHash.mockResolvedValue(null);
    scriptSession(pullSession('pending'), pullSession('resolved', v2PullEvents([v2Draw('1', 'B')])));
    mocks.openResult.mockResolvedValue({ action: 'done' });
    mocks.pullHistory.mockResolvedValue(history(OLD_ROW));
    mocks.card.mockRejectedValue(new Error('not released yet'));
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useGachaPullFlow', () => {
    test('submits once, polls the session until resolved and shows the result without an animation', async () => {
        const { result, invalidate } = setup();

        await startPull(result);

        expect(mocks.prepare).toHaveBeenCalledWith({ packSlug: 'summer', quantity: 1 });
        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(mocks.start).toHaveBeenCalledWith(PREPARED, undefined);
        expect(mocks.session).toHaveBeenCalledTimes(2);
        expect(mocks.session).toHaveBeenCalledWith(SESSION_ID);
        expect(mocks.ensureAccount).not.toHaveBeenCalled();

        const keys = invalidatedKeys(invalidate);
        for (const key of [
            CARDS_QUERY_KEYS.offers('0xsafe'),
            CARDS_QUERY_KEYS.myCards('0xsafe'),
            CARDS_QUERY_KEYS.funding('0xsafe'),
            CARDS_QUERY_KEYS.activities('0xsafe'),
        ]) {
            expect(keys).toContain(JSON.stringify(key));
        }

        expect(mocks.confetti).toHaveBeenCalledTimes(1);
        expect(mocks.openResult).toHaveBeenCalledWith(
            expect.objectContaining({
                draws: [expect.objectContaining({ tokenId: '1', name: 'Card 1', tier: 'B' })],
                quantity: 1,
                accountAddress: '0xsafe',
            }),
        );
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_SUCCESS, {
            slug: 'summer',
            quantity: 1,
            tier: 'B',
        });
        // Only the snapshot before the pull read the history.
        expect(mocks.pullHistory).toHaveBeenCalledTimes(1);
        // The modal resolved `done`: back to idle.
        await waitFor(() => expect(result.current.phase).toBe('idle'));
    });

    test('plays the rip stage while pending / opening (progress 0), reveals on skip; reports the rarest tier', async () => {
        const draws = [v2Draw('1', 'C'), v2Draw('2', 'A'), v2Draw('3', 'B'), v2Draw('4', 'C'), v2Draw('5', 'C')];
        const progress: number[] = [];
        const sessions = [
            pullSession('pending', V2_STAGE_EVENTS.slice(0, 1)),
            pullSession('opening', V2_STAGE_EVENTS),
            pullSession('resolved', v2PullEvents(draws)),
        ];
        let index = 0;
        mocks.session.mockImplementation(async () => {
            progress.push(useGachaFlowStore.getState().progress);
            return sessions[index++];
        });
        mocks.prepare.mockResolvedValue({ ...PREPARED, unsignedPullPayload: { numOfTokens: 5, packId: PACK_ID } });
        useGachaFlowStore.getState().update({ hostMounted: true });
        const { result } = setup(makePack(), 5);

        await startPull(result);

        expect(progress).toEqual([0, 0, 0]);
        expect(result.current.phase).toBe('rip-video');
        expect(result.current.isPulling).toBe(true);
        expect(result.current.progress).toBe(5);
        expect(mocks.openResult).not.toHaveBeenCalled();
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_SUCCESS, {
            slug: 'summer',
            quantity: 5,
            tier: 'A',
        });

        await act(async () => result.current.skipVideo());

        // The stage has its own burst: no confetti on top of it.
        expect(mocks.confetti).not.toHaveBeenCalled();
        expect(mocks.openResult).toHaveBeenCalledTimes(1);
    });

    test('a session read error only means "keep polling"', async () => {
        mocks.session
            .mockRejectedValueOnce(new NetworkError('Failed to fetch'))
            .mockResolvedValueOnce(pullSession('opening'))
            .mockResolvedValue(pullSession('resolved', v2PullEvents([v2Draw('1', 'B')])));
        const { result } = setup();

        await startPull(result);

        expect(mocks.session).toHaveBeenCalledTimes(3);
        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(mocks.openResult).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    test('a resolved session without draws takes them from the pull history and still plays the video', async () => {
        scriptSession(pullSession('resolved', [...V2_STAGE_EVENTS, { event: 'GACHA_V3_DRAW_RESOLVED', data: {} }]));
        mocks.pullHistory
            .mockResolvedValueOnce(history(OLD_ROW))
            .mockImplementation(async () =>
                history(pullRow(V2_PERMIT_FUND_TX_HASH, [historyDraw('6664', { tier: 'C' })]), OLD_ROW),
            );
        useGachaFlowStore.getState().update({ hostMounted: true });
        const { result } = setup(makePack({ gachaRippingPackAnimationVideoUrl: 'https://x/rip.mp4' }));

        await startPull(result);

        expect(result.current.phase).toBe('rip-video');
        // Enriched by the backend: no card detail needed.
        expect(mocks.card).not.toHaveBeenCalled();
        await act(async () => finishGachaVideo());
        expect(mocks.openResult).toHaveBeenCalledWith(
            expect.objectContaining({
                draws: [
                    expect.objectContaining({
                        tokenId: '6664',
                        settlementId: '0xsettle-6664',
                        name: 'Card 6664',
                        tier: 'C',
                        frontImageUrl: 'https://x/6664.png',
                    }),
                ],
            }),
        );
        expect(mocks.enqueueInfo).not.toHaveBeenCalled();
    });

    test('`submission_unknown` is never re-sent: the pull is recovered from the pull history', async () => {
        scriptSession(pullSession('pending'), pullSession('failed', [], 'submission_unknown'));
        mocks.pullHistory
            .mockResolvedValueOnce(history(OLD_ROW))
            .mockResolvedValueOnce(history(OLD_ROW))
            .mockImplementation(async () =>
                history(pullRow('0xnew', [historyDraw('42', { name: null, frontImageUrl: null })]), OLD_ROW),
            );
        mocks.card.mockResolvedValue({
            collectible: {
                name: 'Card 42',
                setName: 'Set',
                cardNumber: null,
                frontImageUrl: 'https://x/front.png',
                backImageUrl: null,
            },
            pricing: null,
            activities: null,
        });
        // Recovered pulls skip the rip animation even when it could play.
        useGachaFlowStore.getState().update({ hostMounted: true });
        const { result } = setup(makePack({ gachaRippingPackAnimationVideoUrl: 'https://x/rip.mp4' }));

        await startPull(result);

        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(mocks.card).toHaveBeenCalledWith('42');
        expect(mocks.openResult).toHaveBeenCalledWith(
            expect.objectContaining({
                draws: [
                    expect.objectContaining({
                        tokenId: '42',
                        name: 'Card 42',
                        tier: 'A',
                        frontImageUrl: 'https://x/front.png',
                    }),
                ],
                accountAddress: '0xsafe',
            }),
        );
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_SUCCESS, {
            slug: 'summer',
            quantity: 1,
            tier: 'A',
        });
        expect(mocks.capture).not.toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, expect.anything());
        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    test('recovery matches the pull by the permitFundTxHash its events carried', async () => {
        scriptSession(pullSession('failed', V2_STAGE_EVENTS, 'incomplete_stream'));
        const other = pullRow('0xsomeone-else', [historyDraw('7')]);
        const mine = pullRow(V2_PERMIT_FUND_TX_HASH, [historyDraw('8')], START_TIME - 60_000);
        mocks.pullHistory.mockResolvedValueOnce(history(OLD_ROW)).mockResolvedValue(history(other, mine, OLD_ROW));
        const { result } = setup();

        await startPull(result);

        expect(mocks.openResult).toHaveBeenCalledWith(
            expect.objectContaining({ draws: [expect.objectContaining({ tokenId: '8' })] }),
        );
    });

    test('`incomplete_stream` without a new pull in the history ends with the pending toast', async () => {
        scriptSession(pullSession('opening'), pullSession('failed', V2_STAGE_EVENTS, 'incomplete_stream'));
        const { result, invalidate } = setup();

        await startPull(result);

        expect(result.current.phase).toBe('error');
        expect(result.current.isPulling).toBe(false);
        expect(mocks.start).toHaveBeenCalledTimes(1);
        // One snapshot before the pull, then one read every interval for 60 s.
        expect(mocks.pullHistory).toHaveBeenCalledTimes(1 + GACHA_RECOVERY_POLL_TIMEOUT / GACHA_RECOVERY_POLL_INTERVAL);
        expect(mocks.pullHistory).toHaveBeenCalledWith('0xsafe', { limit: 20 });
        expect(mocks.enqueueInfo).toHaveBeenCalledWith(PENDING_MESSAGE);
        expect(mocks.enqueueError).not.toHaveBeenCalled();
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, {
            slug: 'summer',
            quantity: 1,
            code: 'incomplete_stream',
        });
        expect(invalidatedKeys(invalidate)).toContain(JSON.stringify(CARDS_QUERY_KEYS.activities('0xsafe')));
        expect(mocks.openResult).not.toHaveBeenCalled();
    });

    test('a session still pending after 3 minutes is reconciled through the pull history', async () => {
        scriptSession(pullSession('pending', [], 'submission_unknown'));
        const { result } = setup();

        await startPull(result);

        expect(mocks.session).toHaveBeenCalledTimes(GACHA_SESSION_POLL_TIMEOUT / GACHA_SESSION_POLL_INTERVAL);
        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(result.current.phase).toBe('error');
        expect(mocks.enqueueInfo).toHaveBeenCalledWith(PENDING_MESSAGE);
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, {
            slug: 'summer',
            quantity: 1,
            code: 'session_timeout',
        });
    });

    test('a failed session is a definitive failure: its reason shows at once without polling the history', async () => {
        scriptSession(
            pullSession(
                'failed',
                [
                    ...V2_STAGE_EVENTS.slice(0, 1),
                    {
                        event: 'pull_failed',
                        data: { code: 'INSUFFICIENT_USDT_AMOUNT', message: 'Not enough USDT.' },
                    },
                ],
                'pull_failed',
            ),
        );
        const { result } = setup();

        await startPull(result);

        expect(result.current.phase).toBe('error');
        expect(mocks.pullHistory).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueInfo).not.toHaveBeenCalled();
        expect(mocks.enqueueError).toHaveBeenCalledWith(
            'Insufficient balance. Deposit USDT to your Cards account and try again.',
            expect.anything(),
        );
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, {
            slug: 'summer',
            quantity: 1,
            code: 'INSUFFICIENT_USDT_AMOUNT',
        });
    });

    test('a 4xx envelope from the pull POST is a rejection: the server reason shows at once without polling', async () => {
        mocks.start.mockRejectedValue(
            new FireflyApiDataError(
                'SAFE addresses are not supported by v2',
                2697,
                { code: 'EOA_PURCHASE_REJECTED' },
                400,
            ),
        );
        const { result } = setup();

        await startPull(result);

        expect(result.current.phase).toBe('error');
        expect(result.current.isPulling).toBe(false);
        expect(mocks.session).not.toHaveBeenCalled();
        // Only the snapshot before the pull; no recovery polling.
        expect(mocks.pullHistory).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueInfo).not.toHaveBeenCalled();
        expect(mocks.enqueueError).toHaveBeenCalledWith('SAFE addresses are not supported by v2', expect.anything());
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, {
            slug: 'summer',
            quantity: 1,
            code: 'EOA_PURCHASE_REJECTED',
        });
    });

    test('asks the wallet for the payment PIN hash before preparing and sends it with the pull', async () => {
        const phases: string[] = [];
        mocks.pinHash.mockImplementation(async () => {
            phases.push(`pin:${useGachaFlowStore.getState().phase}`);
            return 'md5';
        });
        mocks.prepare.mockImplementation(async () => {
            phases.push(`prepare:${useGachaFlowStore.getState().phase}`);
            return PREPARED;
        });
        const { result } = setup();

        await startPull(result);

        // No rip overlay while the wallet panel shows the prompt; the overlay goes up once the pull is sent.
        expect(phases).toEqual(['pin:authorizing', 'prepare:pulling']);
        expect(mocks.pinHash).toHaveBeenCalledTimes(1);
        expect(mocks.pinHash.mock.invocationCallOrder[0]).toBeLessThan(mocks.prepare.mock.invocationCallOrder[0] ?? 0);
        expect(mocks.start).toHaveBeenCalledWith(PREPARED, 'md5');
        expect(mocks.openResult).toHaveBeenCalledTimes(1);
    });

    test('a payment PIN refusal (2653) asks the wallet again, forced, and pulls with a fresh nonce', async () => {
        mocks.pinHash.mockResolvedValueOnce(null).mockResolvedValueOnce('md5');
        mocks.start
            .mockRejectedValueOnce(new FireflyApiDataError('privy_code_hash required', 2653, undefined, 401))
            .mockResolvedValueOnce({ sessionId: SESSION_ID, status: 'pending' });
        const { result } = setup();

        await startPull(result);

        expect(mocks.pinHash).toHaveBeenNthCalledWith(2, { forceRequired: true });
        expect(mocks.prepare).toHaveBeenCalledTimes(2);
        expect(mocks.pinHash.mock.invocationCallOrder[1]).toBeGreaterThan(mocks.start.mock.invocationCallOrder[0] ?? 0);
        expect(mocks.start).toHaveBeenCalledTimes(2);
        expect(mocks.start).toHaveBeenLastCalledWith(PREPARED, 'md5');
        expect(mocks.openResult).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    test('a payment PIN refusal (2653) the wallet cannot answer shows the PIN message without polling', async () => {
        mocks.start.mockRejectedValue(new FireflyApiDataError('privy_code_hash required', 2653, undefined, 401));
        const { result } = setup();

        await startPull(result);

        expect(result.current.phase).toBe('error');
        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(mocks.session).not.toHaveBeenCalled();
        expect(mocks.pullHistory).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueError).toHaveBeenCalledWith(
            'This action needs your wallet payment PIN. Open the Firefly wallet to continue.',
            expect.anything(),
        );
    });

    test('a closed PIN prompt returns to idle without a pull, a toast or a failure event', async () => {
        mocks.pinHash.mockRejectedValue(new PinCodeCancelledError());
        const { result } = setup();

        await startPull(result);

        expect(result.current.phase).toBe('idle');
        expect(mocks.prepare).not.toHaveBeenCalled();
        expect(mocks.start).not.toHaveBeenCalled();
        expect(mocks.enqueueError).not.toHaveBeenCalled();
        expect(mocks.enqueueInfo).not.toHaveBeenCalled();
        expect(mocks.capture).not.toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, expect.anything());
    });

    test('a NetworkError on the pull POST recovers the draws from the pull history', async () => {
        mocks.start.mockRejectedValue(new NetworkError('Failed to fetch /v1/renaiss/gacha/pull/stream'));
        mocks.pullHistory
            .mockResolvedValueOnce(history(OLD_ROW))
            .mockImplementation(async () => history(pullRow('0xnew', [historyDraw('42')]), OLD_ROW));
        const { result } = setup();

        await startPull(result);

        expect(mocks.start).toHaveBeenCalledTimes(1);
        expect(mocks.session).not.toHaveBeenCalled();
        expect(mocks.openResult).toHaveBeenCalledWith(
            expect.objectContaining({ draws: [expect.objectContaining({ tokenId: '42', name: 'Card 42' })] }),
        );
    });

    test('an unexpected pack quantity is rejected before submitting', async () => {
        mocks.prepare.mockResolvedValue({ ...PREPARED, unsignedPullPayload: { numOfTokens: 5, packId: PACK_ID } });
        const { result } = setup();

        await startPull(result);

        expect(mocks.start).not.toHaveBeenCalled();
        expect(result.current.phase).toBe('error');
        expect(mocks.resetAccount).toHaveBeenCalledTimes(1);
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_FAILED, {
            slug: 'summer',
            quantity: 1,
            code: 'UNEXPECTED_PACK_QUANTITY',
        });
    });

    test('the animation and Skip do not wait on the refetches', async () => {
        useGachaFlowStore.getState().update({ hostMounted: true });
        const { result, invalidate } = setup(makePack({ gachaRippingPackAnimationVideoUrl: 'https://x/rip.mp4' }));
        invalidate.mockImplementation(() => new Promise<void>(() => {}));

        await startPull(result);

        expect(result.current.phase).toBe('rip-video');
    });

    test('the result modal still opens when the pack page unmounts mid-pull', async () => {
        let resolve: (value: GachaPullSession) => void = () => {};
        mocks.session.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
        mocks.openResult.mockResolvedValueOnce({ action: 'ripAgain' }).mockResolvedValue({ action: 'done' });
        useGachaFlowStore.getState().update({ hostMounted: true });
        const { result, unmount } = setup(makePack({ gachaRippingPackAnimationVideoUrl: 'https://x/rip.mp4' }));

        let running: Promise<void> = Promise.resolve();
        act(() => {
            running = result.current.startPull();
        });
        await waitFor(() => expect(mocks.session).toHaveBeenCalledTimes(1));
        unmount();

        await act(async () => {
            resolve(pullSession('resolved', [v2DrawsResolvedEvent([v2Draw('1', 'B')])]));
            await running;
        });
        // The global host keeps playing the animation; its end reveals the result.
        expect(useGachaFlowStore.getState().phase).toBe('rip-video');
        await act(async () => finishGachaVideo());

        expect(mocks.openResult).toHaveBeenCalledTimes(1);
        // "Rip again" from the success modal works without the pack page.
        await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(2));
    });

    test('ignores a second start while a pull is running', async () => {
        let resolve: (value: GachaPullSession) => void = () => {};
        mocks.session.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
        const { result } = setup();

        let first: Promise<void> = Promise.resolve();
        await act(async () => {
            first = result.current.startPull();
            await result.current.startPull();
        });
        await act(async () => {
            resolve(pullSession('resolved', v2PullEvents([v2Draw('1', 'B')])));
            await first;
        });

        expect(mocks.prepare).toHaveBeenCalledTimes(1);
        expect(mocks.start).toHaveBeenCalledTimes(1);
    });

    test('sets up the Cards account first when it is not ready', async () => {
        mocks.account = { isReady: false, accountAddress: null };
        mocks.ensureAccount.mockResolvedValue({ ready: true, depositAddress: '0xnew' });
        const { result, invalidate } = setup();

        await startPull(result);

        expect(mocks.ensureAccount).toHaveBeenCalledTimes(1);
        expect(mocks.prepare).toHaveBeenCalledTimes(1);
        expect(invalidatedKeys(invalidate)).toContain(JSON.stringify(CARDS_QUERY_KEYS.offers('0xnew')));
    });

    test('rip again from the result pulls once more', async () => {
        mocks.session.mockResolvedValue(pullSession('resolved', v2PullEvents([v2Draw('1', 'B')])));
        mocks.openResult.mockResolvedValueOnce({ action: 'ripAgain' }).mockResolvedValue({ action: 'done' });
        const { result } = setup();

        await startPull(result);

        await waitFor(() => expect(mocks.start).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(result.current.phase).toBe('idle'));
    });
});
