import { expect, type Page, test } from './fixtures';
import {
    WALLET_LONG_ENS_ADDRESS,
    WALLET_LONG_ENS_NAMES,
    WALLET_SHORT_ENS_ADDRESS,
    WALLET_SHORT_ENS_NAMES,
} from './server-mock/fixtures.mjs';
import { requireServerMock } from './takes';

test.beforeEach(requireServerMock);

async function stubWalletEndpoints(page: Page, address: string, ens: string[]) {
    await page.route('**/v2/wallet/relation**', (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get('walletAddress')?.toLowerCase() !== address) return route.continue();
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    address,
                    wallet_type: 'evm',
                    blockchain: 'ethereum',
                    is_connected: false,
                    verifiedSources: [],
                    ens,
                    primary_ens: ens[0],
                },
            },
        });
    });
    await page.route('**/v2/wallet/status**', (route) =>
        route.fulfill({
            json: { code: 0, data: [{ address, is_hack: false }] },
        }),
    );
}

test('keeps short ENS hover tooltips uncollapsed without a View more toggle', async ({ page }) => {
    await stubWalletEndpoints(page, WALLET_SHORT_ENS_ADDRESS, WALLET_SHORT_ENS_NAMES);
    const response = await page.goto(`/profile/wallet/${WALLET_SHORT_ENS_ADDRESS}`);
    expect(response?.status()).toBe(200);

    const ensIcon = page.locator('[data-profile-action] svg.grayscale').first();
    await expect(ensIcon).toBeVisible();
    await ensIcon.hover();

    const tooltip = page.locator('[data-tippy-root] .tippy-box[data-state="visible"]').first();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(WALLET_SHORT_ENS_NAMES.join(', '));
    await expect(tooltip.getByRole('button', { name: 'View more' })).toHaveCount(0);
});

test('clamps ENS hover tooltips past 10 lines, expands on View more, wraps long labels, and resets on close', async ({
    page,
}) => {
    await stubWalletEndpoints(page, WALLET_LONG_ENS_ADDRESS, WALLET_LONG_ENS_NAMES);
    const response = await page.goto(`/profile/wallet/${WALLET_LONG_ENS_ADDRESS}`);
    expect(response?.status()).toBe(200);

    const ensIcon = page.locator('[data-profile-action] svg.grayscale').first();
    await expect(ensIcon).toBeVisible();
    await ensIcon.hover();

    const tooltip = page.locator('[data-tippy-root] .tippy-box[data-state="visible"]').first();
    await expect(tooltip).toBeVisible();

    const viewMore = tooltip.getByRole('button', { name: 'View more' });
    await expect(viewMore).toBeVisible();
    await expect(viewMore).toHaveAttribute('aria-expanded', 'false');

    const collapsedMetrics = await tooltip.evaluate((box) => {
        const content = box.querySelector('[class*="overflow-wrap"]') as HTMLElement | null;
        return {
            boxHeight: box.getBoundingClientRect().height,
            boxWidth: box.getBoundingClientRect().width,
            contentClientHeight: content?.clientHeight ?? 0,
            contentScrollHeight: content?.scrollHeight ?? 0,
            contentClientWidth: content?.clientWidth ?? 0,
            contentScrollWidth: content?.scrollWidth ?? 0,
        };
    });
    // 10 lines at 24px line-height = 240px; allow small font-metric variance.
    expect(collapsedMetrics.contentClientHeight).toBeLessThanOrEqual(260);
    expect(collapsedMetrics.contentScrollHeight).toBeGreaterThan(collapsedMetrics.contentClientHeight);
    expect(collapsedMetrics.contentScrollWidth).toBeLessThanOrEqual(collapsedMetrics.contentClientWidth + 1);

    // Move across into the interactive tooltip and expand without losing it.
    await viewMore.hover();
    await viewMore.click();

    const viewLess = tooltip.getByRole('button', { name: 'View less' });
    await expect(viewLess).toBeVisible();
    await expect(viewLess).toHaveAttribute('aria-expanded', 'true');

    const expandedMetrics = await tooltip.evaluate((box) => {
        const content = box.querySelector('[class*="overflow-wrap"]') as HTMLElement | null;
        return {
            contentClientHeight: content?.clientHeight ?? 0,
            contentScrollHeight: content?.scrollHeight ?? 0,
            contentClientWidth: content?.clientWidth ?? 0,
            contentScrollWidth: content?.scrollWidth ?? 0,
            overflowY: content ? getComputedStyle(content).overflowY : '',
        };
    });
    expect(expandedMetrics.contentClientHeight).toBeGreaterThan(collapsedMetrics.contentClientHeight);
    expect(expandedMetrics.contentClientHeight).toBeLessThanOrEqual(481);
    expect(expandedMetrics.overflowY).toBe('auto');
    expect(expandedMetrics.contentScrollWidth).toBeLessThanOrEqual(expandedMetrics.contentClientWidth + 1);

    // Collapse back inside the open tooltip.
    await viewLess.click();
    await expect(tooltip.getByRole('button', { name: 'View more' })).toBeVisible();

    // Expand again, close with Escape, and confirm the next hover resets to collapsed.
    await tooltip.getByRole('button', { name: 'View more' }).click();
    await expect(tooltip.getByRole('button', { name: 'View less' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();

    // Move away briefly so the next hover re-triggers mouseenter cleanly.
    await page.mouse.move(10, 10);
    await ensIcon.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip.getByRole('button', { name: 'View more' })).toBeVisible();
});
