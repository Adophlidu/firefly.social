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

    test('a known type redirects to its default source', async ({ page }) => {
        await page.goto('/explore/tokens');
        await expect(page).toHaveURL(/\/explore\/tokens\/trending$/);
    });
});
