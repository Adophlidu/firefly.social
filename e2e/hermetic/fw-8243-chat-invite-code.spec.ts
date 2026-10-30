import { test as base } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8243: /chat is gated on the AI quota (`/v1/ai/quota`): any issued quota unlocks it, and an
 * invite code (`/v1/ai/redeem-code`) grants quota. Every test stubs both, plus the waitlist (`/v1/ai/whitelist/*`). The chat itself is never loaded.
 */

type Json = Record<string, unknown>;

function quota(totalCredits: string) {
    return { code: 0, data: { totalCredits, remainingCredits: totalCredits, usedCredits: '0' } };
}

async function stubChatApi(
    page: import('@playwright/test').Page,
    { totalCredits, redeem = [] }: { totalCredits: string; redeem?: Json[] },
) {
    const redeemBodies: unknown[] = [];
    let credits = totalCredits;
    let whitelistStatus: string | null = null;
    await page.route('**/v1/ai/quota', (route) => route.fulfill({ json: quota(credits) }));
    await page.route('**/v1/ai/redeem-code', (route) => {
        redeemBodies.push(route.request().postDataJSON());
        const next = redeem.shift();
        if (!next) return route.fulfill({ status: 400, json: { code: 2710, error: ['Invitation code is invalid'] } });
        credits = '100';
        return route.fulfill({ json: { code: 0, data: next } });
    });
    const whitelist = () => ({ code: 0, data: { account_id: 'a', status: whitelistStatus, comment: null } });
    await page.route('**/v1/ai/whitelist/status', (route) => route.fulfill({ json: whitelist() }));
    await page.route('**/v1/ai/whitelist/join', (route) => {
        whitelistStatus ??= 'pending';
        return route.fulfill({ json: whitelist() });
    });
    return redeemBodies;
}

const REDEEMED = { credits: 100, expiresAt: '2027-01-01T00:00:00.000Z', redeemedAt: '', alreadyRedeemed: false };

const SHOTS = '.ff-task/FW-8243/verification';

test('an account without quota sees the invite modal; a wrong code errors, a valid one unlocks', async ({ page }) => {
    const redeemBodies = await stubChatApi(page, {
        totalCredits: '0',
        redeem: [REDEEMED],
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

    await input.fill('abc12');
    await expect(unlock).toBeDisabled();
    await input.fill('wrong1');
    await expect(input).toHaveValue('WRONG1');
    await expect(unlock).toBeEnabled();
    await page.screenshot({ path: `${SHOTS}/02-gated-filled.png` });
    await input.press('Enter');
    await expect(page.getByText('Invalid or expired invite code. Please try again.')).toBeVisible();
    await expect(dialog).toBeVisible();
    await expect(input).toHaveValue('');

    await input.fill('a1b2c3');
    await unlock.click();
    await expect(page.getByText('🎉 Access unlocked!')).toBeVisible();
    await expect(dialog).toBeHidden();
    expect(redeemBodies).toEqual([{ code: 'WRONG1' }, { code: 'A1B2C3' }]);
});

test('joining the waitlist keeps the modal open and warns on repeats', async ({ page }) => {
    await stubChatApi(page, { totalCredits: '0' });
    await page.goto('/chat');

    const dialog = page.getByRole('dialog', { name: 'Firefly AI Early Access' });
    const join = dialog.getByRole('button', { name: /Join the waitlist/ });

    await join.click();
    await expect(page.getByText("You're on the waitlist!")).toBeVisible();
    await join.click();
    await expect(page.getByText('You are on the waitlist.')).toBeVisible();
    await expect(dialog.getByLabel('Invite code')).toBeEditable();
});

test('an account with quota gets the chat without the gate', async ({ page }) => {
    await stubChatApi(page, { totalCredits: '100' });
    await page.goto('/chat');

    await expect(page.locator('iframe').first()).toBeAttached();
    await expect(page.getByRole('dialog', { name: 'Firefly AI Early Access' })).toHaveCount(0);
});

test('the modal fits a phone-width viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await stubChatApi(page, { totalCredits: '0' });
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
