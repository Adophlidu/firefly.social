import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', () => ({ SITE_URL: 'https://firefly.social' }));

import { isOwnDeploymentUrl } from '#/helpers/isOwnDeploymentUrl.js';

describe('isOwnDeploymentUrl', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    test.each([
        'https://firefly.social/api/twitter/me',
        'https://FIREFLY.social/svg/lens.svg',
        'http://firefly.social/',
    ])('accepts the configured site origin: %s', (url) => {
        expect(isOwnDeploymentUrl(new URL(url))).toBe(true);
    });

    test.each([
        'https://api.firefly.land/v1/activity/list',
        'https://firefly-exception-tracker.r2d2.to/api/exceptions',
        'https://cdn.jsdelivr.net/npm/foo',
        'https://firefly.social.evil.com/',
        'https://evil.com/?host=firefly.social',
        'https://firefly-social-git-main-dimension-dev.vercel.app/',
    ])('rejects other hosts: %s', (url) => {
        expect(isOwnDeploymentUrl(new URL(url))).toBe(false);
    });

    test('accepts the hosts Vercel assigns to the running deployment', () => {
        vi.stubEnv('VERCEL_URL', 'firefly-social-abc123-dimension-dev.vercel.app');
        vi.stubEnv('VERCEL_BRANCH_URL', 'firefly-social-git-main-dimension-dev.vercel.app');
        vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'firefly-social.vercel.app');

        expect(isOwnDeploymentUrl(new URL('https://firefly-social-abc123-dimension-dev.vercel.app/api/x'))).toBe(true);
        expect(isOwnDeploymentUrl(new URL('https://firefly-social-git-main-dimension-dev.vercel.app/'))).toBe(true);
        expect(isOwnDeploymentUrl(new URL('https://firefly-social.vercel.app/'))).toBe(true);
        expect(isOwnDeploymentUrl(new URL('https://other-project-dimension-dev.vercel.app/'))).toBe(false);
    });
});
