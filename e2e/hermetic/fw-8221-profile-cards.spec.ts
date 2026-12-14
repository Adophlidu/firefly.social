import { expect, test } from './fixtures';
import {
    fail,
    FIREFLY_WALLET_ADDRESS,
    ok,
    OWNED_CARDS,
    renaissAccount,
    type RenaissHandler,
    type RenaissRouteKey,
    SAFE_ADDRESS,
    setupCards,
    skipUnlessCardsEnabled,
    walletFunding,
} from './fixtures/cards';

/**
 * FW-8221 wallet profile: the Renaiss row (AC-33) and the Collections tab (AC-34).
 *
 * Caveat: the wallet profile itself (address, net worth) is resolved by the Firefly backend as
 * usual; only the Renaiss calls are stubbed. Runs signed out so the seeded fake token never reaches
 * the real backend.
 */

const PROFILE_URL = `/profile/wallet/${FIREFLY_WALLET_ADDRESS}`;

const withSafe: Partial<Record<RenaissRouteKey, RenaissHandler>> = {
    user: ({ param }) => ok({ ...renaissAccount(true), address: param }),
    funding: () => ok(walletFunding(100)),
    userCards: () => ok({ collection: OWNED_CARDS, pagination: { total: 2, limit: 20, offset: 0, hasMore: false } }),
};

test.beforeEach(async ({ request }) => {
    await skipUnlessCardsEnabled(request);
});

test.describe('AC-33 Renaiss row', () => {
    test('shows the Safe, Portfolio and card count when the wallet has a Renaiss account', async ({ page }) => {
        const stubs = await setupCards(page, { signedOut: true, handlers: withSafe });
        await page.goto(PROFILE_URL);

        const renaiss = page.getByText('Renaiss', { exact: true });
        await expect(renaiss).toBeVisible({ timeout: 30_000 });
        const row = renaiss.locator('xpath=ancestor::div[.//*[text()="Portfolio"]][1]');
        // Portfolio = $100 cash + $15 + $99 BBBV.
        await expect(row).toContainText('$214');
        await expect(row).toContainText('Cards');
        await expect(row).toContainText('2');
        // The row shows the checksummed, shortened Safe address.
        await expect(row).toContainText(new RegExp(SAFE_ADDRESS.slice(0, 6), 'i'));

        expect(
            stubs.callsOf('user').some((call) => call.param?.toLowerCase() === FIREFLY_WALLET_ADDRESS.toLowerCase()),
        ).toBe(true);
    });

    test('hides the row and the Collections tab when users/:address answers code 1000', async ({ page }) => {
        const stubs = await setupCards(page, { signedOut: true, handlers: { user: () => fail(1000, 500) } });
        await page.goto(PROFILE_URL);

        await expect.poll(() => stubs.callsOf('user').length, { timeout: 30_000 }).toBeGreaterThan(0);
        // Let the answered query render.
        await page.waitForTimeout(1_000);
        await expect(page.getByText('Renaiss', { exact: true })).toHaveCount(0);
        await expect(page.getByRole('link', { name: 'Collections', exact: true })).toHaveCount(0);
    });
});

test.describe('AC-34 Collections tab', () => {
    test('appears for a Renaiss wallet and lists the cards with BBBV pills', async ({ page }) => {
        await setupCards(page, { signedOut: true, handlers: withSafe });
        await page.goto(PROFILE_URL);

        const tab = page.getByRole('link', { name: 'Collections', exact: true });
        await expect(tab).toBeVisible({ timeout: 30_000 });
        await tab.click();
        await expect(page).toHaveURL(/\/cards$/);

        const mewtwo = page.getByRole('link', { name: 'Premium Mewtwo' });
        await expect(mewtwo).toBeVisible();
        await expect(mewtwo).toContainText('BBBV $99');
        await expect(mewtwo).toHaveAttribute('href', /\/cards\/card\/202$/);
        await expect(page.getByRole('link', { name: 'Budget Pikachu' })).toContainText('BBBV $15');
    });
});
