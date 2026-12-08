import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * Next keeps a page that was left in a hidden `<Activity>`, so its state is there on return, unless
 * the page's entry component is a plain `memo()` one: React remounts that with every RSC payload (#12805).
 */

async function stubBackend(page: Page, baseURL: string | undefined) {
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);
    for (const host of ['api.firefly.land', 'api-dev.firefly.land']) {
        await page.route(`https://${host}/**`, (route) =>
            route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } }),
        );
    }
    await page.route('**/v1/ai/quota', (route) =>
        route.fulfill({ json: { code: 0, data: { totalCredits: '9', remainingCredits: '9', usedCredits: '0' } } }),
    );
}

/** A client-side navigation, like a `<Link>` click. */
async function navigate(page: Page, path: string) {
    await page.evaluate(
        (to) => (window as unknown as { next: { router: { push(to: string): void } } }).next.router.push(to),
        path,
    );
    await expect.poll(() => new URL(page.url()).pathname, { timeout: 30_000 }).toBe(path);
}

async function leaveAndReturn(page: Page, path: string) {
    await navigate(page, '/settings/general');
    await expect(page.getByText('Display', { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await navigate(page, path);
}

/** The payload that used to remount the page arrives after the page is shown again. */
async function settle(page: Page) {
    await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
}

test('chat recents keeps the search', async ({ page, baseURL }) => {
    await stubBackend(page, baseURL);
    await page.goto('/chat/recents');
    const search = page.getByRole('searchbox', { name: 'Search chats' }).filter({ visible: true });
    // Repeated, since a press before hydration does nothing; by key, since a snackbar can cover the button.
    await expect(async () => {
        if (!(await search.isVisible())) {
            await page.getByRole('button', { name: 'Search chats' }).press('Enter', { timeout: 1_000 });
        }
        await expect(search).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 40_000 });
    await search.fill('airdrop');

    await leaveAndReturn(page, '/chat/recents');
    await expect(page.getByRole('heading', { name: 'Recents' })).toBeVisible();
    await settle(page);
    await expect(search).toHaveValue('airdrop');
});

test.describe('perps market page', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('keeps the market view', async ({ page, baseURL }) => {
        await stubBackend(page, baseURL);
        await page.goto('/perpetuals/BTC');
        const orderBook = page.getByRole('tab', { name: 'Order Book' }).filter({ visible: true });
        await expect(async () => {
            await orderBook.click({ timeout: 1_000 });
            await expect(orderBook).toHaveAttribute('aria-selected', 'true', { timeout: 1_000 });
        }).toPass({ timeout: 40_000 });

        await leaveAndReturn(page, '/perpetuals/BTC');
        await expect(orderBook).toBeVisible();
        await settle(page);
        await expect(orderBook).toHaveAttribute('aria-selected', 'true');
    });
});
