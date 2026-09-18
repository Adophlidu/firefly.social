import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchAccountRecommendations: vi.fn(),
    fetchAccounts: vi.fn(),
    ensureLensResult: vi.fn(),
    getSessionFromStorage: vi.fn(),
    getLensClient: vi.fn(),
    formatLensProfileV3: vi.fn(),
    captureException: vi.fn(),
}));

vi.mock('@lens-protocol/client/actions', () => ({
    fetchAccountRecommendations: mocks.fetchAccountRecommendations,
    fetchAccounts: mocks.fetchAccounts,
}));
vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'RUNTIME_ERROR' },
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: mocks.getSessionFromStorage,
}));
vi.mock('#/providers/lens/getLensClient.js', () => ({
    getLensClient: mocks.getLensClient,
}));
vi.mock('#/providers/lens/ensureLensResult.js', () => ({
    ensureLensResult: mocks.ensureLensResult,
}));
vi.mock('#/providers/lens/formatLensProfile.js', () => ({
    formatLensProfileV3: mocks.formatLensProfileV3,
}));

const { getLensSuggestedFollows } = await import('#/providers/lens/getLensSuggestedFollows.js');

const SESSION = { profileId: '0x1234567890123456789012345678901234567890' };

function page(items: string[], next?: string) {
    return { items, pageInfo: { next } };
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLensClient.mockReturnValue('lens-client');
    mocks.getSessionFromStorage.mockReturnValue(null);
    mocks.formatLensProfileV3.mockImplementation((item: string) => ({ profileId: item }));
});

describe('getLensSuggestedFollows', () => {
    it('ranks by account score when signed out', async () => {
        mocks.fetchAccounts.mockReturnValue('accounts-request');
        mocks.ensureLensResult.mockResolvedValue(page(['a', 'b'], 'cursor-2'));

        const result = await getLensSuggestedFollows();

        expect(mocks.fetchAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchAccounts).toHaveBeenCalledWith('lens-client', expect.anything());
        expect(result).toMatchObject({
            data: [{ profileId: 'a' }, { profileId: 'b' }],
            nextIndicator: { id: 'cursor-2' },
        });
    });

    it('uses personalized recommendations when signed in', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.ensureLensResult.mockResolvedValue(page(['r1']));

        await getLensSuggestedFollows();

        expect(mocks.fetchAccountRecommendations).toHaveBeenCalledWith('lens-client', expect.anything());
        expect(mocks.fetchAccounts).not.toHaveBeenCalled();
    });

    it('falls back to account-score accounts when the recommendations backend fails', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.fetchAccounts.mockReturnValue('accounts-request');
        mocks.ensureLensResult
            .mockRejectedValueOnce(new Error('RPC error: status: NotFound'))
            .mockResolvedValueOnce(page(['f1', 'f2']));

        const result = await getLensSuggestedFollows();

        expect(mocks.fetchAccounts).toHaveBeenCalledWith('lens-client', {
            cursor: undefined,
            pageSize: 'FIFTY',
            orderBy: 'ACCOUNT_SCORE',
        });
        // the Spanner-outage NotFound signature is suppressed: known upstream degradation
        expect(mocks.captureException).not.toHaveBeenCalled();
        expect(result).toMatchObject({ data: [{ profileId: 'f1' }, { profileId: 'f2' }] });
    });

    it('propagates the error when the fallback list also fails', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.fetchAccounts.mockReturnValue('accounts-request');
        mocks.ensureLensResult
            .mockRejectedValueOnce(new Error('RPC error: status: NotFound'))
            .mockRejectedValueOnce(new Error('fallback failed'));

        await expect(getLensSuggestedFollows()).rejects.toThrow('fallback failed');
    });

    it('skips recommendations on account-score pages (untagged cursor) even when signed in', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccounts.mockReturnValue('accounts-request');
        mocks.ensureLensResult.mockResolvedValue(page(['a2'], 'accounts-cursor-3'));

        const result = await getLensSuggestedFollows(createIndicator(undefined, 'accounts-cursor-2'));

        expect(mocks.fetchAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchAccounts).toHaveBeenCalledWith('lens-client', {
            cursor: 'accounts-cursor-2',
            pageSize: 'FIFTY',
            orderBy: 'ACCOUNT_SCORE',
        });
        expect(mocks.captureException).not.toHaveBeenCalled();
        // an accounts-sourced page must keep the chain untagged even while signed in
        expect(result).toMatchObject({ nextIndicator: { id: 'accounts-cursor-3' } });
    });

    it('tags the next cursor when the page came from recommendations', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.ensureLensResult.mockResolvedValue(page(['r1'], 'recs-cursor-2'));

        const result = await getLensSuggestedFollows();

        expect(result).toMatchObject({ nextIndicator: { id: 'lens-recs:recs-cursor-2' } });
    });

    it('strips the tag when paginating a recommendations chain', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.ensureLensResult.mockResolvedValue(page(['r2'], 'recs-cursor-3'));

        await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(mocks.fetchAccountRecommendations).toHaveBeenCalledWith('lens-client', {
            cursor: 'recs-cursor-2',
            pageSize: 'FIFTY',
            account: SESSION.profileId,
        });
        expect(mocks.fetchAccounts).not.toHaveBeenCalled();
    });

    it('ends the list when a recommendations chain breaks mid-way', async () => {
        mocks.getSessionFromStorage.mockReturnValue(SESSION);
        mocks.fetchAccountRecommendations.mockReturnValue('recommendations-request');
        mocks.ensureLensResult.mockRejectedValueOnce(new Error('[GraphQL] Bad user input - Invalid cursor'));

        const result = await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(result.data).toEqual([]);
        expect(result.nextIndicator).toBeUndefined();
        expect(mocks.fetchAccounts).not.toHaveBeenCalled();
        expect(mocks.captureException).toHaveBeenCalledOnce();
    });

    it('ends the list without telemetry when the session disappears mid-chain', async () => {
        // getSessionFromStorage defaults to null (signed out)
        const result = await getLensSuggestedFollows(createIndicator(undefined, 'lens-recs:recs-cursor-2'));

        expect(result.data).toEqual([]);
        expect(result.nextIndicator).toBeUndefined();
        expect(mocks.fetchAccountRecommendations).not.toHaveBeenCalled();
        expect(mocks.fetchAccounts).not.toHaveBeenCalled();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });
});
