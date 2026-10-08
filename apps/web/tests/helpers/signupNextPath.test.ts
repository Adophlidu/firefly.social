import { SignupStep } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { buildSignupPath, resolveSignupNextPath } from '#/helpers/signupNextPath.js';

describe('resolveSignupNextPath', () => {
    test('accepts a same-origin path with its query', () => {
        expect(resolveSignupNextPath('/following/posts')).toBe('/following/posts');
        expect(resolveSignupNextPath('/bookmarks/farcaster?tab=posts')).toBe('/bookmarks/farcaster?tab=posts');
    });

    test.each([
        undefined,
        null,
        '',
        'following/posts',
        'https://evil.example/',
        '//evil.example/',
        '/\\evil.example',
        '/following\npath',
        '/signup',
        '/signup?next=%2Fposts',
        '/signup/',
    ])('rejects %j', (value) => {
        expect(resolveSignupNextPath(value)).toBeUndefined();
    });
});

describe('buildSignupPath', () => {
    test('encodes the next page into the signup URL', () => {
        expect(buildSignupPath('/following/posts?source=lens')).toBe(
            '/signup?next=%2Ffollowing%2Fposts%3Fsource%3Dlens',
        );
    });

    test('opens a given step, before next so the step reads first', () => {
        expect(buildSignupPath('/posts', SignupStep.LoginSocialPlatform)).toBe(
            '/signup?step=login_social_platform&next=%2Fposts',
        );
        expect(buildSignupPath(undefined, SignupStep.LoginSocialPlatform)).toBe('/signup?step=login_social_platform');
    });

    test('falls back to a bare /signup for an invalid next', () => {
        expect(buildSignupPath(undefined)).toBe('/signup');
        expect(buildSignupPath('https://evil.example/')).toBe('/signup');
        expect(buildSignupPath('/signup')).toBe('/signup');
    });
});
