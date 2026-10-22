import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';

type Rewrite = { source: string; destination: string };

const { rewritesConfig } = (await import(
    pathToFileURL(resolve(process.cwd(), '.next-config/rewrites.config.ts')).href
)) as { rewritesConfig: () => Promise<Rewrite[]> };

const BRANCH_WALLET = 'https://firefly-social-wallet-git-feat-x-dimension-dev.vercel.app';

function destinationOf(rewrites: Rewrite[], source: string) {
    return rewrites.find((x) => x.source === source)?.destination;
}

describe('rewritesConfig PREVIEW_WALLET_ORIGIN', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    test('points both wallet paths at the override on a Preview', async () => {
        vi.stubEnv('VERCEL_ENV', 'preview');
        vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'feat/x');
        vi.stubEnv('PREVIEW_WALLET_ORIGIN', `${BRANCH_WALLET}/`);

        const rewrites = await rewritesConfig();

        expect(destinationOf(rewrites, '/wallet-iframe')).toBe(`${BRANCH_WALLET}/wallet-iframe/`);
        expect(destinationOf(rewrites, '/wallet-iframe/:path*')).toBe(`${BRANCH_WALLET}/wallet-iframe/:path*`);
        expect(destinationOf(rewrites, '/perp-kline-chart')).toBe(`${BRANCH_WALLET}/wallet-iframe/perp-kline-chart`);
        // Non-wallet paths are untouched by the override (the exact host may come from rewrite.config.dev.json).
        expect(destinationOf(rewrites, '/dm-iframe')).not.toContain(BRANCH_WALLET);
    });

    test('uses the staging wallet when the override is not set', async () => {
        vi.stubEnv('VERCEL_ENV', 'preview');
        vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'feat/x');
        vi.stubEnv('PREVIEW_WALLET_ORIGIN', '');

        const rewrites = await rewritesConfig();

        expect(destinationOf(rewrites, '/wallet-iframe')).toBe(
            'https://firefly-social-wallet-staging.firefly.social/wallet-iframe/',
        );
    });

    test.each([
        ['production', 'production', 'main'],
        ['canary', 'preview', 'bump-version-8.7.3'],
    ])('ignores the override on %s', async (_, env, ref) => {
        vi.stubEnv('VERCEL_ENV', env);
        vi.stubEnv('VERCEL_GIT_COMMIT_REF', ref);
        vi.stubEnv('PREVIEW_WALLET_ORIGIN', BRANCH_WALLET);

        const rewrites = await rewritesConfig();

        expect(destinationOf(rewrites, '/wallet-iframe')).not.toContain(BRANCH_WALLET);
    });

    test.each(['not a url', 'http://firefly-social-wallet-git-x.vercel.app', 'https://evil.example.com'])(
        'fails the build on an invalid override: %s',
        async (value) => {
            vi.stubEnv('VERCEL_ENV', 'preview');
            vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'feat/x');
            vi.stubEnv('PREVIEW_WALLET_ORIGIN', value);

            await expect(rewritesConfig()).rejects.toThrow('PREVIEW_WALLET_ORIGIN');
        },
    );
});
