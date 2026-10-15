import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetchSession: vi.fn(), query: vi.fn(), resume: vi.fn() }));
vi.mock('#/providers/firefly-lens/fetchFireflyLensSession.js', () => ({ fetchFireflyLensSession: mocks.fetchSession }));
vi.mock('#/providers/firefly-lens/fireflyLensGraphQL.js', () => ({ queryFireflyLensGraphQL: mocks.query }));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: { session: null, resumeSession: mocks.resume },
}));

import { canReplyToFireflyLensPost } from '#/providers/firefly-lens/canReplyToFireflyLensPost.js';

beforeEach(() => vi.resetAllMocks());

describe('Firefly Lens reply permission', () => {
    it('checks permission with the publishing Firefly session', async () => {
        const session = { token: 'firefly-token' };
        mocks.fetchSession.mockResolvedValue(session);
        mocks.query.mockResolvedValue({
            value: { operations: { canComment: { __typename: 'PostOperationValidationPassed' } } },
        });
        await expect(canReplyToFireflyLensPost('post')).resolves.toBe(true);
        expect(mocks.resume).toHaveBeenCalledWith(session);
        expect(mocks.query).toHaveBeenCalledWith('FireflyLensReplyPermission', expect.stringContaining('canComment'), {
            request: { post: 'post' },
        });
    });

    it.each(['PostOperationValidationFailed', 'PostOperationValidationUnknown'])(
        'preserves the %s gate',
        async (__typename) => {
            mocks.fetchSession.mockResolvedValue({ token: 'firefly-token' });
            mocks.query.mockResolvedValue({ value: { operations: { canComment: { __typename } } } });
            await expect(canReplyToFireflyLensPost('post')).resolves.toBe(false);
        },
    );

    it('does not fall back to another Lens account when the Firefly session is missing', async () => {
        mocks.fetchSession.mockResolvedValue(null);
        await expect(canReplyToFireflyLensPost('post')).rejects.toThrow('No Firefly Lens session found');
        expect(mocks.query).not.toHaveBeenCalled();
    });
});
