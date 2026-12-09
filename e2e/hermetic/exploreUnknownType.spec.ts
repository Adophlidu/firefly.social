import { expect, test } from '@playwright/test';

test.describe('explore routes, signed out', () => {
    test('an unknown type shows the not found page instead of redirecting to itself', async ({ page }) => {
        let navigations = 0;
        page.on('request', (request) => {
            if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations += 1;
        });

        await page.goto('/explore/unknown');
        await expect(page.getByText('Page not found')).toBeVisible();
        await expect(page).toHaveURL(/\/explore\/unknown$/);
        expect(navigations).toBe(1);
    });

    test('a source the type does not support shows the not found page', async ({ page }) => {
        await page.goto('/explore/clubs/x');
        await expect(page.getByText('Page not found')).toBeVisible();
    });

    for (const path of [
        '/explore/tokens/unknown',
        '/explore/users/unknown',
        '/explore/clubs/unknown',
        '/explore/unknown/unknown',
    ]) {
        test(`${path} shows the not found page without an error`, async ({ page }) => {
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));

            await page.goto(path);
            await expect(page.getByText('Page not found')).toBeVisible();
            // The tabs above the page must survive too.
            await expect(page.getByRole('link', { name: 'Clubs', exact: true })).toBeVisible();
            expect(errors.filter((message) => message.includes('Unreachable'))).toEqual([]);
        });
    }

    for (const path of [
        '/explore/tokens/top-searches',
        '/explore/users/x',
        '/explore/users/twitter',
        '/explore/clubs/farcaster',
    ]) {
        test(`${path} still opens`, async ({ page }) => {
            await page.goto(path);
            await expect(
                page.locator('a[href="/explore/tokens/trending"], a[href="/explore/clubs/lens"]').first(),
            ).toBeVisible();
            await page.waitForLoadState('load');
            await expect(page.getByText('Page not found')).toHaveCount(0);
        });
    }

    test('a known type redirects to its default source', async ({ page }) => {
        await page.goto('/explore/tokens');
        await expect(page).toHaveURL(/\/explore\/tokens\/trending$/);
    });
});
