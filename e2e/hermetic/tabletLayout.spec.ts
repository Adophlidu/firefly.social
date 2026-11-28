import { expect, test } from './fixtures';

test.use({ hasTouch: true });

test.beforeEach(async ({ page }) => {
    // Layout and advertisement loading must also work without a signed-in profile.
    await page.addInitScript(() => localStorage.removeItem('firefly-state'));
    await page.route('**/api/advertisements', (route) =>
        route.fulfill({
            json: [
                { sort: 0, image: '/image/advertisement/download.webp', link: '/tablet-layout-test-ad', type: 'link' },
            ],
        }),
    );
});

test('home adapts between mobile, portrait, tablet and desktop without overlapping columns', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/posts', { waitUntil: 'domcontentloaded' });

    const left = page.locator('aside[data-sidebar]');
    const right = page.locator('main + aside');

    for (const width of [390, 618, 619, 820, 1023, 1024, 1180, 1279, 1280, 1366, 820]) {
        await test.step(`${width}px`, async () => {
            await page.setViewportSize({ width, height: 820 });
            await expect(left).toBeVisible({ visible: width >= 619 });
            await expect(right).toBeVisible({ visible: width >= 1024 });

            await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

            if (width < 1024) return;

            // Read all columns in one frame: the desktop container animates its width on resize.
            const geometry = await page.evaluate(() => {
                const main = document.querySelector('main')!;
                const mainBox = main.getBoundingClientRect();
                const leftBox = document.querySelector('aside[data-sidebar]')!.getBoundingClientRect();
                const rightBox = main.nextElementSibling!.getBoundingClientRect();
                const padding = Number.parseFloat(getComputedStyle(main).paddingLeft);
                return {
                    leftRight: leftBox.right,
                    contentLeft: mainBox.left + padding,
                    mainRight: mainBox.right,
                    rightLeft: rightBox.left,
                    contentWidth: mainBox.width - padding,
                    rightWidth: rightBox.width,
                    rightRight: rightBox.right,
                };
            });

            expect(geometry.contentLeft).toBeCloseTo(geometry.leftRight, 0);
            expect(geometry.mainRight).toBeCloseTo(geometry.rightLeft, 0);
            expect(geometry.contentWidth).toBeGreaterThanOrEqual(500);
            expect(geometry.rightWidth).toBe(width < 1280 ? 288 : 384);
            expect(geometry.rightRight).toBeLessThanOrEqual(width);
            await expect(right.locator('input')).toBeVisible();
            await expect(right.locator('a[href="/tablet-layout-test-ad"]')).toBeVisible();
        });
    }
});

test('event and not-found pages use the same tablet column geometry', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });

    for (const path of ['/events', '/tablet-layout-missing-page']) {
        await test.step(path, async () => {
            await page.goto(path, { waitUntil: 'domcontentloaded' });

            const right = page.locator('main + aside');
            await expect(right).toBeVisible();
            const mainBox = (await page.locator('main').boundingBox())!;
            const rightBox = (await right.boundingBox())!;
            expect(mainBox.x + mainBox.width).toBeCloseTo(rightBox.x, 0);
            expect(rightBox.width).toBe(288);
            expect(rightBox.x + rightBox.width).toBeLessThanOrEqual(1024);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
        });
    }
});
