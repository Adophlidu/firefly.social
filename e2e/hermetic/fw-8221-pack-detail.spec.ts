import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    ariaLabels,
    DISCLAIMER_STORAGE_KEY,
    LONG_DESCRIPTION,
    ok,
    packDetail,
    readyAccountHandlers,
    setupCards,
    skipUnlessCardsEnabled,
} from './fixtures/cards';

/** FW-8221 Card Pack Detail (`/cards/pack/:slug`). */

const PACK_URL = '/cards/pack/pandora-28';
const ON_CHAIN_PACK_ID = '0x61a4c92ba92fa711ec3d78b9c12a0c52619053076d9d3552448efd76d6d141c4';

test.beforeEach(async ({ request }) => {
    await skipUnlessCardsEnabled(request);
});

test.describe('AC-12 header', () => {
    test('shows the pack name and Back goes to /cards without history', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto(PACK_URL);

        await expect(page.getByRole('heading', { level: 1, name: 'PANDORA 28' })).toBeVisible();
        await page.getByRole('button', { name: 'Back' }).click();
        await expect(page).toHaveURL(/\/cards$/);
    });
});

test.describe('AC-13 / AC-14 pull history and provably fair', () => {
    test('lists recent pulls with tier and BBBV, and explains the section in a tooltip', async ({ page }) => {
        const stubs = await setupCards(page, { signedOut: true });
        await page.goto(PACK_URL);

        const history = page.getByRole('region', { name: 'Pull history' });
        const pulls = history.getByRole('link');
        await expect
            .poll(() => ariaLabels(pulls))
            .toEqual(['Art Rare #143 Krookodile', 'Art Rare #090 Skwovet', 'Shiny Star V #212 Flapple']);
        await expect(pulls.first()).toContainText('Tier C');
        await expect(pulls.first()).toContainText('BBBV $49.49');
        await expect(pulls.first()).toHaveAttribute('href', /\/cards\/card\/9441$/);

        await history.getByRole('button', { name: 'About pull history' }).hover();
        await expect(page.getByText('Pulls appear here after their buyback offer period has expired.')).toBeVisible();

        expect(stubs.callsOf('pullHistory')[0]?.param).toBe('pandora-28');
    });

    test('links to Renaiss Fair with the on-chain pack id in a new tab, and All Gacha to /cards', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto(PACK_URL);

        const fair = page.getByRole('link', { name: 'Provably fair odds, verified by Renaiss Fair' });
        await expect(fair).toHaveAttribute(
            'href',
            `https://fair.renaiss.xyz/verify-a-gacha?machine=${ON_CHAIN_PACK_ID}`,
        );
        await expect(fair).toHaveAttribute('target', '_blank');
        await expect(page.getByRole('link', { name: 'All Gacha' })).toHaveAttribute('href', /\/cards$/);
    });
});

test.describe('AC-15 tier tabs', () => {
    test('rarest tier first and selected; switching reloads contents with the new tier', async ({ page }) => {
        const stubs = await setupCards(page, { signedOut: true });
        await page.goto(PACK_URL);

        const tabs = page.getByRole('tab');
        await expect(tabs).toHaveCount(4);
        await expect(tabs.nth(0)).toContainText('Tier S');
        await expect(tabs.nth(1)).toContainText('Tier A');
        await expect(tabs.nth(2)).toContainText('Tier B');
        await expect(tabs.nth(3)).toContainText('Tier C');
        await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
        // `$min – $max` and chance.
        await expect(tabs.nth(0)).toContainText('$147 – $474.6');
        await expect(tabs.nth(2)).toContainText('$46–$58');
        await expect(tabs.nth(2)).toContainText('15%');

        const panel = page.getByRole('tabpanel');
        await expect(panel.getByRole('link', { name: 'Tier S Charizard' })).toBeVisible();
        // The same token twice folds into one cell with an x2 badge.
        await expect(panel.getByRole('link', { name: 'Tier S Charizard' })).toHaveCount(1);
        await expect(panel.getByText('x2')).toBeVisible();
        expect(stubs.callsOf('contents').some((call) => call.url.searchParams.get('tier') === 'S')).toBe(true);

        await tabs.nth(2).click();
        await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
        await expect(panel.getByRole('link', { name: 'Tier B Sample Card' })).toBeVisible();
        expect(stubs.callsOf('contents').some((call) => call.url.searchParams.get('tier') === 'B')).toBe(true);
    });

    test('an empty contents cache shows the syncing empty state', async ({ page }) => {
        await setupCards(page, {
            signedOut: true,
            handlers: {
                contents: () =>
                    ok({ cards: [], items: [], pagination: { total: 0, limit: 20, offset: 0, hasMore: false } }),
            },
        });
        await page.goto(PACK_URL);

        await expect(page.getByText('Pack contents are being synced. Ripping still works.')).toBeVisible();
    });
});

test.describe('AC-16 / AC-17 rip panel', () => {
    test('the stepper goes 1 → 5 → 10 and the price follows', async ({ page }) => {
        await setupCards(page, { handlers: readyAccountHandlers(1000) });
        await page.goto(PACK_URL);

        const panel = page.getByRole('region', { name: 'PANDORA 28' });
        await expect(panel).toContainText('$28/pack');
        await expect(panel).toContainText('Pack contains');
        await expect(panel).toContainText('90%');

        const quantity = panel.getByRole('group', { name: 'Pack quantity' });
        const increase = quantity.getByRole('button', { name: 'Increase quantity' });
        const decrease = quantity.getByRole('button', { name: 'Decrease quantity' });

        await expect(quantity.locator('output')).toHaveText('1x');
        await expect(decrease).toBeDisabled();
        await expect(panel.getByRole('button', { name: 'Rip a pack for $28' })).toBeEnabled();

        await increase.click();
        await expect(quantity.locator('output')).toHaveText('5x');
        await expect(panel.getByRole('button', { name: 'Rip a pack for $140' })).toBeVisible();

        await increase.click();
        await expect(quantity.locator('output')).toHaveText('10x');
        await expect(panel.getByRole('button', { name: 'Rip a pack for $280' })).toBeVisible();
        await expect(increase).toBeDisabled();

        await decrease.click();
        await expect(quantity.locator('output')).toHaveText('5x');
    });

    test('signed out: the CTA asks to log in', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto(PACK_URL);

        await expect(page.getByRole('button', { name: 'Log in to rip' })).toBeEnabled();
    });

    test('a sold-out pack shows a disabled Sold Out button', async ({ page }) => {
        await setupCards(page, {
            handlers: {
                ...readyAccountHandlers(1000),
                pack: () => ok(packDetail('pandora-28', { stage: 'soldout-or-restocking' })),
            },
        });
        await page.goto(PACK_URL);

        await expect(page.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    });
});

test.describe('AC-18 pack info', () => {
    test('a long description is clamped with Show more / Show less', async ({ page }) => {
        await setupCards(page, {
            signedOut: true,
            handlers: { pack: () => ok(packDetail('pandora-28', { description: LONG_DESCRIPTION })) },
        });
        await page.goto(PACK_URL);

        await expect(page.getByText('Pack info')).toBeVisible();
        const toggle = page.getByRole('button', { name: 'Show more' });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');

        await toggle.click();
        const collapse = page.getByRole('button', { name: 'Show less' });
        await expect(collapse).toHaveAttribute('aria-expanded', 'true');

        await collapse.click();
        await expect(page.getByRole('button', { name: 'Show more' })).toBeVisible();
    });
});

test.describe('AC-19 legal disclaimer', () => {
    const disclaimerOf = (page: Page) => page.getByRole('dialog').filter({ hasText: 'Legal Disclaimer' });

    /** The gate opens from an effect after hydration and the geo lookup; give it a moment. */
    async function expectNoDisclaimer(page: Page) {
        await expect(page.getByRole('heading', { level: 1, name: 'PANDORA 28' })).toBeVisible();
        await page.waitForTimeout(1_500);
        await expect(disclaimerOf(page)).toHaveCount(0);
    }

    test('shows once with the visitor country, then never again after acknowledging', async ({ page }) => {
        await setupCards(page, { signedOut: true, acknowledgeDisclaimer: false, geo: { country: 'US', region: null } });
        await page.goto(PACK_URL);

        const dialog = disclaimerOf(page);
        // The headlessui dialog wrapper has no box of its own; assert on its title.
        await expect(dialog.getByText('Legal Disclaimer', { exact: true })).toBeVisible();
        const countryName = await page.evaluate(() => new Intl.DisplayNames(['en'], { type: 'region' }).of('US'));
        await expect(dialog).toContainText(`You are accessing this service from ${countryName}.`);

        await dialog.getByRole('button', { name: 'I Understand, Continue.' }).click();
        await expect(dialog).toHaveCount(0);
        expect(await page.evaluate((key) => localStorage.getItem(key), DISCLAIMER_STORAGE_KEY)).toBe('1');

        await page.reload();
        await expectNoDisclaimer(page);
    });

    test('closing it with X keeps the pack page and does not acknowledge (it shows again on the next visit)', async ({
        page,
    }) => {
        await setupCards(page, { signedOut: true, acknowledgeDisclaimer: false });
        await page.goto(PACK_URL);

        const dialog = disclaimerOf(page);
        await dialog.getByRole('button', { name: 'Close' }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page).toHaveURL(new RegExp(`${PACK_URL}$`));
        await expect(page.getByRole('heading', { level: 1, name: 'PANDORA 28' })).toBeVisible();
        expect(await page.evaluate((key) => localStorage.getItem(key), DISCLAIMER_STORAGE_KEY)).toBeNull();

        await page.reload();
        await expect(disclaimerOf(page).getByText('Legal Disclaimer', { exact: true })).toBeVisible();
    });

    test('a visitor outside the restricted list sees no disclaimer', async ({ page }) => {
        await setupCards(page, { signedOut: true, acknowledgeDisclaimer: false, geo: { country: 'JP', region: null } });
        await page.goto(PACK_URL);
        await expectNoDisclaimer(page);
    });

    test('an unknown location sees it', async ({ page }) => {
        await setupCards(page, { signedOut: true, acknowledgeDisclaimer: false, geo: { country: null, region: null } });
        await page.goto(PACK_URL);

        const dialog = disclaimerOf(page);
        await expect(dialog.getByText('Legal Disclaimer', { exact: true })).toBeVisible();
        await expect(dialog).not.toContainText('You are accessing this service from');
    });
});
