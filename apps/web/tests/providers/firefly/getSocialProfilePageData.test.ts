import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    getSocialProfileByHandlePageData,
    getSocialProfileResultByHandle,
} from '#/providers/firefly/metadata/getSocialProfilePageData.js';

const { cacheLife, getProfileByHandle, loggerWarn, withServerDeadline } = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    getProfileByHandle: vi.fn(),
    loggerWarn: vi.fn(),
    withServerDeadline: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/helpers/withDeadline.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/withDeadline.js')>()),
    withServerDeadline,
}));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({ getProfileByHandle }),
}));
vi.mock('#/helpers/compactProfileForPageTransfer.js', () => ({
    // passthrough so the active-profile shape flows through unchanged
    compactProfileForPageTransfer: <T>(profile: T) => profile,
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: loggerWarn } }));

describe('getSocialProfilePageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        withServerDeadline.mockImplementation(async (load: () => Promise<unknown>) => {
            return { done: true, value: await load() };
        });
    });

    it('returns an active profile with a 5-minute lifetime', async () => {
        getProfileByHandle.mockResolvedValue({ source: Source.Bsky, profileId: 'did:plc:test' });

        const result = await getSocialProfileResultByHandle(Source.Bsky, 'alice.bsky.social');

        expect(result).toEqual({ kind: 'active', profile: { source: Source.Bsky, profileId: 'did:plc:test' } });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 300 });
        expect(withServerDeadline).toHaveBeenCalledWith(expect.any(Function), 5_000);
    });

    it('returns absent when the provider resolves no profile', async () => {
        getProfileByHandle.mockResolvedValue(null);

        const result = await getSocialProfileResultByHandle(Source.Bsky, 'alice.bsky.social');

        expect(result).toEqual({ kind: 'absent' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 300 });
    });

    it('encodes a suspended account with a shorter lifetime', async () => {
        const { AccountSuspendedError } = await import('#/constants/error.js');
        getProfileByHandle.mockRejectedValue(new AccountSuspendedError('banned-profile', Source.Farcaster));

        const result = await getSocialProfileResultByHandle(Source.Farcaster, 'banned-profile');

        expect(result).toEqual({ kind: 'suspended' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('encodes a suspended X account wrapped in AggregateError as data', async () => {
        const { AccountSuspendedError } = await import('#/constants/error.js');
        const { AuthenticationError } = await import('@dimensiondev/utils/error');
        getProfileByHandle.mockRejectedValue(
            new AggregateError(
                [new AccountSuspendedError('alice', Source.Twitter), new AuthenticationError('Unauthorized')],
                'At least one of the attempts fails',
            ),
        );

        const result = await getSocialProfileResultByHandle(Source.Twitter, 'alice');

        expect(result).toEqual({ kind: 'suspended' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('encodes a missing account as data with a shorter lifetime', async () => {
        const { NotFoundError } = await import('@dimensiondev/utils/error');
        getProfileByHandle.mockRejectedValue(new NotFoundError('Account not found'));

        const result = await getSocialProfileResultByHandle(Source.Lens, 'missing');

        expect(result).toEqual({ kind: 'not-found' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('encodes a Firefly hub HTTP 404 as not-found data', async () => {
        const { FetchError } = await import('#/constants/error.js');
        getProfileByHandle.mockRejectedValue(
            new FetchError('missing', 'https://api.firefly.land/v3/farcaster-hub/user/profile', 404, 'Not Found', ''),
        );

        const result = await getSocialProfileResultByHandle(Source.Farcaster, 'gone');

        expect(result).toEqual({ kind: 'not-found' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('defers an unauthenticated X not-found error to the client instead of returning 404', async () => {
        const { AuthenticationError, NotFoundError } = await import('@dimensiondev/utils/error');
        getProfileByHandle.mockRejectedValue(
            new AggregateError(
                [
                    new NotFoundError('The twitter profile not found with handle: end2endmask'),
                    new AuthenticationError('Unauthorized'),
                ],
                'At least one of the attempts fails',
            ),
        );

        const result = await getSocialProfileResultByHandle(Source.Twitter, 'end2endmask');

        expect(result).toEqual({ kind: 'pending' });
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('defers a transient X SSR error to the client without caching it', async () => {
        const { AuthenticationError } = await import('@dimensiondev/utils/error');
        getProfileByHandle.mockRejectedValue(
            new AggregateError([new Error('Nitter 502'), new AuthenticationError('Unauthorized')], 'all failed'),
        );

        const result = await getSocialProfileResultByHandle(Source.Twitter, 'end2endmask');

        expect(result).toEqual({ kind: 'pending' });
        expect(cacheLife).not.toHaveBeenCalled();
        expect(loggerWarn).toHaveBeenCalledWith(
            '[ssr-twitter] social profile fetch failed, deferring to client',
            expect.objectContaining({ handle: 'end2endmask' }),
        );
    });

    it('does not convert a transient profile error into a cached absence', async () => {
        getProfileByHandle.mockRejectedValue(new Error('upstream unavailable'));

        await expect(getSocialProfileResultByHandle(Source.Bsky, 'alice.bsky.social')).rejects.toThrow(
            'upstream unavailable',
        );
        expect(cacheLife).not.toHaveBeenCalled();
    });

    it('defers to the client without caching a fallback when the server deadline is exceeded', async () => {
        withServerDeadline.mockResolvedValue({ done: false });

        const result = await getSocialProfileResultByHandle(Source.Bsky, 'alice.bsky.social');

        expect(result).toEqual({ kind: 'pending' });
        expect(cacheLife).not.toHaveBeenCalled();
        expect(loggerWarn).toHaveBeenCalledWith('[ssr-deadline] social profile fetch timed out', expect.anything());
    });

    it('maps everything but active to null for page data consumers', async () => {
        getProfileByHandle.mockResolvedValue(null);
        await expect(getSocialProfileByHandlePageData(Source.Bsky, 'alice.bsky.social')).resolves.toBeNull();
    });
});
