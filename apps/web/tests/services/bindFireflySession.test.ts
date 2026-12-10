import { SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FetchError, FireflyAlreadyBoundError } from '#/constants/error.js';
import { BskySession } from '#/providers/bsky/Session.js';
import { FarcasterSession, FarcasterSponsorship } from '#/providers/farcaster/Session.js';
import { LensSession } from '#/providers/lens/Session.js';
import { ThirdPartySession } from '#/providers/third-party/Session.js';
import { TwitterSession } from '#/providers/twitter/Session.js';

const mocks = vi.hoisted(() => ({
    assertSession: vi.fn(),
    fetch: vi.fn(),
    fetchJson: vi.fn(),
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        assertSession: mocks.assertSession,
        fetch: mocks.fetch,
    },
}));

vi.mock('#/helpers/fetchJson.js', () => ({
    fetchJson: mocks.fetchJson,
}));

vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.firefly.land' },
}));

const { bindFireflySession } = await import('#/services/bindFireflySession.js');

function createFetchError(path: string, body: Record<string, unknown>) {
    const text = JSON.stringify(body);
    return new FetchError(
        `[fetch] failed to fetch: POST 400  https://api.firefly.land${path}\n${text}`,
        `https://api.firefly.land${path}`,
        400,
        '',
        text,
    );
}

describe('bindFireflySession already-bound detection', () => {
    beforeEach(() => {
        mocks.assertSession.mockReset();
        mocks.fetch.mockReset();
        mocks.fetchJson.mockReset();
    });

    it('throws FireflyAlreadyBoundError for Lens HTTP 400 already-bound responses', async () => {
        const session = new LensSession('0x8A5E', 'lens-token', 0, 0, 'refresh', '0xowner', 'id');
        mocks.fetch.mockRejectedValueOnce(
            createFetchError('/v3/user/bindLens', {
                code: 231,
                error: ['This wallet already bound to the other account'],
            }),
        );

        const error = await bindFireflySession(session).catch((err: unknown) => err);

        expect(error).toBeInstanceOf(FireflyAlreadyBoundError);
        expect((error as FireflyAlreadyBoundError).source).toBe(Source.Lens);
        expect((error as FireflyAlreadyBoundError).profileId).toBe('0x8A5E');
        expect((error as FireflyAlreadyBoundError).session).toBe(session);
    });

    it('throws FireflyAlreadyBoundError for Twitter HTTP 400 already-bound responses', async () => {
        const session = new TwitterSession('2043563613', 'tok', 0, 0, {
            clientId: '2043563613',
            accessToken: 'at',
            accessTokenSecret: 'ats',
            consumerKey: 'ck',
            consumerSecret: 'cs',
        });
        mocks.fetchJson.mockResolvedValueOnce({ success: true, data: 'encrypted-payload' });
        mocks.fetch.mockRejectedValueOnce(
            createFetchError('/exchange/bindTwitter', {
                code: 230,
                error: ['This Twitter already bound to the other account'],
            }),
        );

        const error = await bindFireflySession(session).catch((err: unknown) => err);

        expect(error).toBeInstanceOf(FireflyAlreadyBoundError);
        expect((error as FireflyAlreadyBoundError).source).toBe(Source.Twitter);
        expect((error as FireflyAlreadyBoundError).profileId).toBe('2043563613');
        expect((error as FireflyAlreadyBoundError).session).toBe(session);
    });

    it('throws FireflyAlreadyBoundError for Farcaster both GrantPermission/Sponsorship and RelayService flows', async () => {
        const sponsorshipSession = new FarcasterSession(
            '6786',
            '0xpriv',
            0,
            0,
            'signer-token',
            undefined,
            `${FarcasterSponsorship.Firefly}-0xsig`,
        );
        mocks.fetch.mockResolvedValueOnce({
            code: 232,
            error: ['This farcaster already bound to the other account'],
        });

        const sponsorshipError = await bindFireflySession(sponsorshipSession).catch((err: unknown) => err);
        expect(sponsorshipError).toBeInstanceOf(FireflyAlreadyBoundError);
        expect((sponsorshipError as FireflyAlreadyBoundError).source).toBe(Source.Farcaster);
        expect((sponsorshipError as FireflyAlreadyBoundError).profileId).toBe('6786');
        expect((sponsorshipError as FireflyAlreadyBoundError).session).toBe(sponsorshipSession);

        const relaySession = new FarcasterSession('__not_depend_secret__', '__not_depend_secret__', 0, 0, '', 'ch-tok');
        mocks.fetch.mockResolvedValueOnce({
            code: 232,
            error: ['This farcaster already bound to the other account'],
        });

        const relayError = await bindFireflySession(relaySession).catch((err: unknown) => err);
        expect(relayError).toBeInstanceOf(FireflyAlreadyBoundError);
        expect((relayError as FireflyAlreadyBoundError).source).toBe(Source.Farcaster);
        expect((relayError as FireflyAlreadyBoundError).session).toBe(relaySession);
    });

    it('throws FireflyAlreadyBoundError for Bluesky HTTP 400 code 239 and preserves non-conflict errors', async () => {
        const session = new BskySession('did:plc:3prqnzbfhoxet2gk7vjv33is', 0, 0, 'https://bsky.social', {
            active: true,
            accessJwt: 'jwt',
            refreshJwt: 'rjwt',
            did: 'did:plc:3prqnzbfhoxet2gk7vjv33is',
            handle: 'alice.bsky.social',
        });
        mocks.fetch.mockRejectedValueOnce(
            createFetchError('/v3/auth/bsky/binding', {
                code: 239,
                error: ['BSKY has already been taken.'],
            }),
        );

        const conflictError = await bindFireflySession(session).catch((err: unknown) => err);
        expect(conflictError).toBeInstanceOf(FireflyAlreadyBoundError);
        expect((conflictError as FireflyAlreadyBoundError).source).toBe(Source.Bsky);
        expect((conflictError as FireflyAlreadyBoundError).profileId).toBe('did:plc:3prqnzbfhoxet2gk7vjv33is');
        expect((conflictError as FireflyAlreadyBoundError).session).toBe(session);

        const otherError = createFetchError('/v3/auth/bsky/binding', {
            code: 1791,
            error: ['Fail to binding with bsky'],
        });
        mocks.fetch.mockRejectedValueOnce(otherError);
        await expect(bindFireflySession(session)).rejects.toBe(otherError);
    });

    it('throws FireflyAlreadyBoundError for Google, Apple, Telegram, and Email and forwards signal for Email', async () => {
        const cases = [
            {
                session: new ThirdPartySession(SessionType.Google, 'g-1', 'id-tok', 0, 0),
                path: '/v3/user/bindGoogle',
                source: Source.Google,
                message: 'This Google already bound to the other account',
            },
            {
                session: new ThirdPartySession(SessionType.Apple, 'a-1', 'id-tok', 0, 0, { nonce: 'n' }),
                path: '/v3/user/bindApple',
                source: Source.Apple,
                message: 'This Apple already bound to the other account',
            },
            {
                session: new ThirdPartySession(SessionType.Telegram, '', 'tg-tok', 0, 0),
                path: '/v3/user/bindTelegram',
                source: Source.Telegram,
                message: 'This Telegram already bound to the other account',
            },
            {
                session: new ThirdPartySession(SessionType.Email, 'e-1', 'tok', 0, 0, {
                    email: 'alice@example.com',
                    passcode: '123456',
                }),
                path: '/v3/user/bindEmail',
                source: Source.Email,
                message: 'Email has already been taken.',
            },
        ];

        for (const item of cases) {
            const controller = new AbortController();
            mocks.fetch.mockRejectedValueOnce(createFetchError(item.path, { code: 234, error: [item.message] }));

            const error = await bindFireflySession(item.session, controller.signal).catch((err: unknown) => err);

            expect(error).toBeInstanceOf(FireflyAlreadyBoundError);
            expect((error as FireflyAlreadyBoundError).source).toBe(item.source);
            expect((error as FireflyAlreadyBoundError).session).toBe(item.session);
            expect(mocks.fetch).toHaveBeenLastCalledWith(
                `https://api.firefly.land${item.path}`,
                expect.objectContaining({ signal: controller.signal }),
            );
        }
    });
});
