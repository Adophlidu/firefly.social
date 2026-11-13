import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

// #11829 SU11: one Back behaviour on the sign-in step, and no silent bad URLs.
test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 852 } });

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('firefly-state'));
});

const welcomeHeading = /Everything app for Web3 natives/i;
const signInHeading = 'Pick a way to sign in';

/** Welcome -> sign-in; retried because a click before hydration does nothing (and pushes nothing). */
async function openSignIn(page: Page) {
    await expect(async () => {
        await page.getByRole('button', { name: 'Sign In' }).click();
        await expect(page.getByRole('heading', { name: signInHeading })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 60_000 });
}

test('an unknown step shows welcome and says so in the URL', async ({ page }) => {
    await page.goto('/signup?step=bogus', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: welcomeHeading })).toBeVisible({ timeout: 60_000 });
    await expect(page).toHaveURL(/step=welcome/);
});

test('browser Back from sign-in returns to welcome', async ({ page }) => {
    await page.goto('/signup', { waitUntil: 'domcontentloaded' });
    await openSignIn(page);
    await expect(page).toHaveURL(/step=login_social_platform/);

    await page.goBack();
    await expect(page.getByRole('heading', { name: welcomeHeading })).toBeVisible();
});

test('the in-page back arrow pops the same entry instead of stacking a new one', async ({ page }) => {
    await page.goto('/signup', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: welcomeHeading })).toBeVisible({ timeout: 60_000 });
    const before = await page.evaluate(() => history.length);
    await openSignIn(page);

    await page.getByRole('button', { name: 'Back' }).first().click();
    await expect(page.getByRole('heading', { name: welcomeHeading })).toBeVisible();
    // back on the entry it was pushed from (plain /signup here), not a new ?step=welcome entry
    await expect(page).not.toHaveURL(/step=login_social_platform/);
    // the pushed sign-in entry is still there to go Forward to, but no second welcome was added
    expect(await page.evaluate(() => history.length)).toBe(before + 1);
});
