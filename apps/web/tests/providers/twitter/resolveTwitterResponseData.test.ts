import { ServerErrorCodes } from '@dimensiondev/enums';
import { AuthenticationError, NotFoundError } from '@dimensiondev/utils/error';
import type { InlineErrorV2 } from 'twitter-api-v2';
import { describe, expect, it } from 'vitest';

import { AccountSuspendedError } from '#/constants/error.js';
import { createTwitterErrorResponseJSON } from '#/providers/twitter/createTwitterErrorResponse.js';
import { resolveTwitterResponseData } from '#/providers/twitter/resolveTwitterResponseData.js';

describe('resolveTwitterResponseData', () => {
    it('returns data on success', () => {
        expect(resolveTwitterResponseData({ success: true, data: { id: '1' } })).toEqual({ id: '1' });
    });

    it('maps X API v2 Not Found Error messages to NotFoundError', () => {
        expect(() =>
            resolveTwitterResponseData({
                success: false,
                error: {
                    code: ServerErrorCodes.UNKNOWN,
                    message: 'Not Found Error: Could not find user with username: [missing_user].',
                },
            }),
        ).toThrow(NotFoundError);

        expect(() =>
            resolveTwitterResponseData({
                success: false,
                error: { code: ServerErrorCodes.UNKNOWN, message: 'Could not find user with id: [123].' },
            }),
        ).toThrow(NotFoundError);
    });

    it('maps target user suspension to AccountSuspendedError while keeping auth suspension as AuthenticationError', () => {
        expect(() =>
            resolveTwitterResponseData({
                success: false,
                error: { code: ServerErrorCodes.UNKNOWN, message: 'User has been suspended: [banned_user].' },
            }),
        ).toThrow(AccountSuspendedError);

        expect(() =>
            resolveTwitterResponseData({
                success: false,
                error: {
                    code: ServerErrorCodes.UNKNOWN,
                    message: 'The user used for authentication is suspended',
                },
            }),
        ).toThrow(AuthenticationError);
    });
});

describe('createTwitterErrorResponseJSON', () => {
    it('returns HTTP 404 for X API v2 Not Found Error', async () => {
        const errors: InlineErrorV2[] = [
            {
                title: 'Not Found Error',
                detail: 'Could not find user with username: [missing_user].',
                type: 'https://api.twitter.com/2/problems/resource-not-found',
            },
        ];
        const response = createTwitterErrorResponseJSON(errors);
        expect(response.status).toBe(404);
        expect(await response.json()).toMatchObject({
            success: false,
            error: {
                message: 'Not Found Error: Could not find user with username: [missing_user].',
            },
        });
    });

    it('returns HTTP 403 for X API v2 Forbidden errors', async () => {
        const errors: InlineErrorV2[] = [
            {
                title: 'Forbidden',
                detail: 'User has been suspended: [banned_user].',
                type: 'https://api.twitter.com/2/problems/not-authorized-for-resource',
            },
        ];
        const response = createTwitterErrorResponseJSON(errors);
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
            success: false,
            error: {
                message: 'User has been suspended: [banned_user].',
            },
        });
    });
});
