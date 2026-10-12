import { test as base } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8243: /chat is gated by an invite code. The seeded session carries no payload UID, so the
 * gate asks `/api/chat/access`, which every test stubs. The chat itself is never loaded.
 */

type Json = Record<string, unknown>;

async function stubChatApi(
    page: import('@playwright/test').Page,
    { whitelisted, redeem = [], waitlist = [] }: { whitelisted: boolean; redeem?: Json[]; waitlist?: Json[] },
) {
    const redeemBodies: unknown[] = [];
    await page.route('**/api/chat/access', (route) =>
        route.fulfill({ json: { success: true, data: { whitelisted } } }),
    );
    await page.route('**/api/chat/invite-codes/redeem', (route) => {
        redeemBodies.push(route.request().postDataJSON());
        return route.fulfill({ json: { success: true, data: redeem.shift() ?? { redeemed: false } } });
    });
    await page.route('**/api/chat/waitlist', (route) =>
        route.fulfill({ json: { success: true, data: waitlist.shift() ?? { joined: false } } }),
    );
    return redeemBodies;
}

const SHOTS = '.ff-task/FW-8243/verification';

test('a non-whitelisted account sees the invite modal; a wrong code clears, a valid one unlocks', async ({ page }) => {
    const redeemBodies = await stubChatApi(page, {
        whitelisted: false,
        redeem: [{ redeemed: false }, { redeemed: true }],
    });
    await page.goto('/chat');

    const dialog = page.getByRole('dialog', { name: 'Firefly AI Early Access' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Closed Alpha · Invite-Only')).toBeVisible();
    await expect(dialog.getByText('Each invite code can only be redeemed once.')).toBeVisible();
    // The placeholder stands in for the chat; no chat iframe for a gated account.
    await expect(page.locator('iframe')).toHaveCount(0);

    const input = dialog.getByLabel('Invite code');
    const unlock = dialog.getByRole('button', { name: 'Unlock Access' });
    await expect(input).toBeFocused();
    await expect(unlock).toBeDisabled();
    await page.screenshot({ path: `${SHOTS}/01-gated-empty.png` });

    await input.fill('  wrong-code ');
    await expect(unlock).toBeEnabled();
    await page.screenshot({ path: `${SHOTS}/02-gated-filled.png` });
    await input.press('Enter');
    await expect(page.getByText('Invalid or expired invite code. Please try again.')).toBeVisible();
    await expect(input).toHaveValue('');
    await expect(dialog).toBeVisible();

    await input.fill('FIREFLY-AI-ALPHA');
    await unlock.click();
    await expect(page.getByText('🎉 Access unlocked!')).toBeVisible();
    await expect(dialog).toBeHidden();
    expect(redeemBodies).toEqual([{ code: 'wrong-code' }, { code: 'FIREFLY-AI-ALPHA' }]);
});

test('joining the waitlist keeps the modal open and warns on repeats', async ({ page }) => {
    await stubChatApi(page, { whitelisted: false, waitlist: [{ joined: true }, { joined: false }] });
    await page.goto('/chat');

    const dialog = page.getByRole('dialog', { name: 'Firefly AI Early Access' });
    const join = dialog.getByRole('button', { name: /Join the waitlist/ });

    await join.click();
    await expect(page.getByText("You're on the waitlist!")).toBeVisible();
    await join.click();
    await expect(page.getByText('You are on the waitlist.')).toBeVisible();
    await expect(dialog.getByLabel('Invite code')).toBeEditable();
});

test('a whitelisted account gets the chat without the gate', async ({ page }) => {
    await stubChatApi(page, { whitelisted: true });
    await page.goto('/chat');

    await expect(page.locator('iframe').first()).toBeAttached();
    await expect(page.getByRole('dialog', { name: 'Firefly AI Early Access' })).toHaveCount(0);
});

test('the modal fits a phone-width viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await stubChatApi(page, { whitelisted: false });
    await page.goto('/chat');

    const dialog = page.getByRole('dialog', { name: 'Firefly AI Early Access' });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
    await page.screenshot({ path: `${SHOTS}/03-gated-mobile.png` });
});

base('a signed-out visitor is asked to log in instead of seeing the invite modal', async ({ page }) => {
    await page.goto('/chat');

    // With forced signup the login step is its own page that returns to /chat; otherwise the login modal opens.
    const loginButton = page.getByRole('button', { name: 'Log in to use Firefly AI' });
    await expect
        .poll(async () => /\/signup\?.*next=%2Fchat/.test(page.url()) || (await loginButton.isVisible()))
        .toBe(true);
    await expect(page.getByRole('dialog', { name: 'Firefly AI Early Access' })).toHaveCount(0);
});
