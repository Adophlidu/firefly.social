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
        expect(mocks.captureException).toHaveBeenCalledOnce();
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
});
