import { expect, test } from './fixtures';

/**
 * FW-8217: Privacy Policy and Terms of Service are hosted on firefly.social
 * instead of the retired mask.notion.site pages.
 */
test.describe('legal pages', () => {
    test('privacy policy renders the full document', async ({ page }) => {
        await page.goto('/privacy-policy');
        await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
        await expect(page.getByRole('heading', { name: '1. Introduction' })).toBeVisible();
        await expect(page.getByRole('heading', { name: '12. Contact Us' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'info@mask.io' })).toHaveAttribute('href', 'mailto:info@mask.io');
        await expect(page.getByRole('link', { name: /Browse Firefly/ })).toBeVisible();
    });

    test('terms of service renders the full document', async ({ page }) => {
        await page.goto('/terms-of-service');
        await expect(page.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeVisible();
        await expect(page.getByRole('heading', { name: '1. Acceptance of Terms' })).toBeVisible();
        await expect(page.getByText('Last Updated: 3/4/2026')).toBeVisible();
    });

    test('sidebar footer links to the hosted pages', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto('/explore');
        const footer = page.locator('nav', { hasText: '© 2026 Firefly' });
        await expect(footer.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', /\/privacy-policy$/);
        await footer.getByRole('link', { name: 'Terms of Service' }).click();
        await expect(page).toHaveURL(/\/terms-of-service$/);
        await expect(page.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeVisible();
    });

    test('settings more links to the hosted pages', async ({ page }) => {
        await page.goto('/settings/more');
        await expect(page.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', /\/privacy-policy$/);
        await expect(page.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute(
            'href',
            /\/terms-of-service$/,
        );
    });
});
