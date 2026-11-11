import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchLensAccountRecommendations: vi.fn(),
    fetchLensFollowers: vi.fn(),
    getSessionFromStorage: vi.fn(),
    formatLensProfileV3: vi.fn(),
    captureException: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'RUNTIME_ERROR' },
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: mocks.getSessionFromStorage,
}));
vi.mock('#/providers/lens/lensProfileApi.js', () => ({
    fetchLensAccountRecommendations: mocks.fetchLensAccountRecommendations,
    fetchLensFollowers: mocks.fetchLensFollowers,
}));
vi.mock('#/providers/lens/formatLensProfile.js', () => ({
    formatLensProfileV3: mocks.formatLensProfileV3,
}));

const { getLensSuggestedFollows } = await import('#/providers/lens/getLensSuggestedFollows.js');

const SESSION = { profileId: '0x1234567890123456789012345678901234567890' };
const SEED = '0x97eA27f43F221CF1685Dd10e298d29B56e811169';

function page(items: string[], next?: string) {
    return { items: items.map((follower) => ({ follower })), pageInfo: { next } };
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionFromStorage.mockReturnValue(null);
    mocks.formatLensProfileV3.mockImplementation((item: string) => ({ profileId: item }));
});

describe('getLensSuggestedFollows', () => {
    it('falls back to the score-ordered followers of the Lens seed account when signed out', async () => {
        mocks.fetchLensFollowers.mockResolvedValue(page(['a', 'b'], 'cursor-2'));

        const result = await getLensSuggestedFollows();

        expect(mocks.fetchLensAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchLensFollowers).toHaveBeenCalledWith(
            expect.objectContaining({
                account: SEED,
                cursor: undefined,
                pageSize: 'FIFTY',
                orderBy: 'ACCOUNT_SCORE',
            }),
        );
        expect(result).toMatchObject({
            data: [{ profileId: 'a' }, { profileId: 'b' }],
            nextIndicator: { id: 'cursor-2' },
        });
    });

    it('uses personalized recommendations when signed in', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockResolvedValue(page(['r1']));

        await getLensSuggestedFollows();

        expect(mocks.fetchLensAccountRecommendations).toHaveBeenCalledWith(
            expect.objectContaining({
                account: SESSION.profileId,
                pageSize: 'FIFTY',
            }),
        );
        expect(mocks.fetchLensFollowers).not.toHaveBeenCalled();
    });

    it('falls back to the seed followers when the recommendations backend fails', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockRejectedValueOnce(new Error('RPC error: status: NotFound'));
        mocks.fetchLensFollowers.mockResolvedValueOnce(page(['f1', 'f2']));

        const result = await getLensSuggestedFollows();

        expect(mocks.fetchLensFollowers).toHaveBeenCalledWith({
            account: SEED,
            cursor: undefined,
            pageSize: 'FIFTY',
            orderBy: 'ACCOUNT_SCORE',
        });
        // the dead-ML-project NotFound signature is suppressed: known upstream degradation
        expect(mocks.captureException).not.toHaveBeenCalled();
        expect(result).toMatchObject({ data: [{ profileId: 'f1' }, { profileId: 'f2' }] });
    });

    it('propagates the error when the fallback list also fails', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockRejectedValueOnce(new Error('RPC error: status: NotFound'));
        mocks.fetchLensFollowers.mockRejectedValueOnce(new Error('fallback failed'));

        await expect(getLensSuggestedFollows()).rejects.toThrow('fallback failed');
    });

    it('skips recommendations on fallback pages (untagged cursor) even when signed in', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensFollowers.mockResolvedValue(page(['a2'], 'followers-cursor-3'));

        const result = await getLensSuggestedFollows(createIndicator(undefined, 'followers-cursor-2'));

        expect(mocks.fetchLensAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchLensFollowers).toHaveBeenCalledWith({
            account: SEED,
            cursor: 'followers-cursor-2',
            pageSize: 'FIFTY',
            orderBy: 'ACCOUNT_SCORE',
        });
        expect(mocks.captureException).not.toHaveBeenCalled();
        // a fallback-sourced page must keep the chain untagged even while signed in
        expect(result).toMatchObject({ nextIndicator: { id: 'followers-cursor-3' } });
    });

    it('tags the next cursor when the page came from recommendations', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockResolvedValue(page(['r1'], 'recs-cursor-2'));

        const result = await getLensSuggestedFollows();

        expect(result).toMatchObject({ nextIndicator: { id: 'lens-recs:recs-cursor-2' } });
    });

    it('strips the tag when paginating a recommendations chain', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockResolvedValue(page(['r2'], 'recs-cursor-3'));

        await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(mocks.fetchLensAccountRecommendations).toHaveBeenCalledWith({
            cursor: 'recs-cursor-2',
            pageSize: 'FIFTY',
            account: SESSION.profileId,
        });
        expect(mocks.fetchLensFollowers).not.toHaveBeenCalled();
    });

    it('ends the list when a recommendations chain breaks mid-way', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchLensAccountRecommendations.mockRejectedValueOnce(
            new Error('[GraphQL] Bad user input - Invalid cursor'),
        );

        const result = await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(result.data).toEqual([]);
        expect(result.nextIndicator).toBeUndefined();
        expect(mocks.fetchLensFollowers).not.toHaveBeenCalled();
        expect(mocks.captureException).toHaveBeenCalledOnce();
    });

    it('ends the list without telemetry when the session disappears mid-chain', async () => {
        // getSessionFromStorage defaults to null (signed out)
        const result = await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(result.data).toEqual([]);
        expect(result.nextIndicator).toBeUndefined();
        expect(mocks.fetchLensAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchLensFollowers).not.toHaveBeenCalled();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });
});
