import { expect, test } from './fixtures';

// #11829 SU1/SU2: on small phones every sign-in option must be reachable. A phone UA, so the
// page shows the open-app button the way a real phone does instead of the desktop QR code.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

test.use({ hasTouch: true, isMobile: true, userAgent: IPHONE_UA });

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('firefly-state'));
});

/** Whether a tap at the centre of the element lands on it (not on a card edge or the artwork). */
function isTappable(element: HTMLElement) {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return box.bottom <= innerHeight && !!hit && (hit === element || element.contains(hit));
}

test('iPhone SE shows "More social options" without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/signup?step=login_social_platform', { waitUntil: 'domcontentloaded' });
    const more = page.getByRole('button', { name: 'More social options' });
    await expect(more).toBeVisible({ timeout: 60_000 });

    await expect.poll(() => more.evaluate(isTappable)).toBe(true);
});

test('landscape phone can scroll to "More social options"', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.goto('/signup?step=login_social_platform', { waitUntil: 'domcontentloaded' });
    const more = page.getByRole('button', { name: 'More social options' });
    await more.waitFor({ state: 'attached', timeout: 60_000 });

    await more.scrollIntoViewIfNeeded();
    await expect.poll(() => more.evaluate(isTappable)).toBe(true);
});
