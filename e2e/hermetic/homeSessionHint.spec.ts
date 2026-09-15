import { expect, test as base, type Page } from '@playwright/test';

import { test as seededTest } from './fixtures';

const HINT_COOKIE = 'firefly_session_hint';

async function expectHint(page: Page, value: '0' | '1') {
    await expect
        .poll(async () => {
            const cookie = (await page.context().cookies()).find(({ name }) => name === HINT_COOKIE);
            return cookie?.value;
        })
        .toBe(value);
}

base.describe('home session hint without a persisted session', () => {
    base('cookie 0 keeps following and discover on-page while signed out', async ({ context, page }) => {
        await context.addCookies([{ name: HINT_COOKIE, value: '0', url: 'http://localhost:3000', sameSite: 'Lax' }]);

        await page.goto('/following/posts');
        await expect(page).toHaveURL(/\/following\/posts$/);

        await page.goto('/posts');
        await expect(page).toHaveURL(/\/posts$/);
    });

    base(
        'missing or forged cookie recovers from the real store without a private request',
        async ({ context, page }) => {
            const privateRequests: string[] = [];
            page.on('request', (request) => {
                if (request.headers().authorization || request.url().includes('/v2/lens_account/account')) {
                    privateRequests.push(request.url());
                }
            });
            await context.addCookies([
                { name: HINT_COOKIE, value: '1', url: 'http://localhost:3000', sameSite: 'Lax' },
            ]);

            await page.goto('/following/posts');

            await expect(page).toHaveURL(/\/following\/posts$/);
            await expectHint(page, '0');
            expect(privateRequests).toEqual([]);
        },
    );

    base('an expired hint behaves like a missing cookie', async ({ context, page }) => {
        await context.addCookies([
            {
                name: HINT_COOKIE,
                value: '1',
                url: 'http://localhost:3000',
                sameSite: 'Lax',
                expires: Math.floor(Date.now() / 1000) - 60,
            },
        ]);

        await page.goto('/following/posts');

        await expect(page).toHaveURL(/\/following\/posts$/);
        await expectHint(page, '0');
    });
});

seededTest('a legacy localStorage session backfills a missing hint before continuing', async ({ page }) => {
    await page.goto('/following/posts');

    await expect(page).toHaveURL(/\/following\/posts$/);
    await expectHint(page, '1');
});
