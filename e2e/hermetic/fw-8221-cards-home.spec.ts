import { expect, test } from './fixtures';
import {
    ariaLabels,
    DEFAULT_RENAISS_HANDLERS,
    expectNetworkOnEveryCall,
    fail,
    ok,
    OWNED_CARDS,
    readyAccountHandlers,
    setupCards,
    skipUnlessCardsEnabled,
    ZACIAN_OFFER,
} from './fixtures/cards';

/** FW-8221 Cards home (`/cards`): entry, Live Gacha, My Collections. */

test.beforeEach(async ({ request }) => {
    await skipUnlessCardsEnabled(request);
});

test.describe('AC-1 entry', () => {
    test('the sidebar shows Cards and /cards renders the Live Gacha section', async ({ page }) => {
        const stubs = await setupCards(page, { signedOut: true });
        await page.goto('/cards');

        const menuEntry = page.locator('aside[data-sidebar]').getByRole('link', { name: 'Cards', exact: true });
        await expect(menuEntry).toBeVisible();
        await expect(menuEntry).toHaveAttribute('href', /\/cards$/);

        await expect(page.getByRole('heading', { level: 1, name: 'Cards' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Live Gacha' })).toBeVisible();
        await expect(page.getByRole('link', { name: /^Open PANDORA 28,/ })).toBeVisible();

        // Every Renaiss request carries `network=`.
        expect(stubs.callsOf('packs')[0]?.url.searchParams.get('stage')).toBe('active');
        expectNetworkOnEveryCall(stubs.calls);
    });
});

test.describe('AC-5 / AC-7 Live Gacha', () => {
    test('packs are sorted by price ascending and show their tags, price and EV', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto('/cards');

        const packs = page
            .getByRole('region', { name: 'Live Gacha' })
            .getByRole('link', { name: /^Open .+ per pack$/ });
        await expect(packs).toHaveCount(5);
        await expect
            .poll(() => ariaLabels(packs))
            .toEqual([
                'Open PANDORA 28, $28 per pack',
                'Open PANDORA 48, $48 per pack',
                'Open Adventure Pack, $66 per pack',
                'Open PANDORA 88, $88 per pack',
                'Open PANDORA 248, $250 per pack',
            ]);

        const cheapest = packs.first();
        await expect(cheapest).toContainText('Live');
        await expect(cheapest).toContainText('Infinite');
        await expect(cheapest).toContainText('$28/pack');
        await expect(cheapest).toContainText('EV $31');
        await expect(cheapest).toContainText('Instant buyback');
        await expect(cheapest).toContainText('90%');

        const limited = page.getByRole('link', { name: /^Open Adventure Pack,/ });
        await expect(limited).toContainText('Limited');
        await expect(limited).toContainText('EV $63.85');
        // Top prize = featuredCardFmvInUsd (cents).
        await expect(limited).toContainText('Top prize');
        await expect(limited).toContainText('$1,900');
    });

    test('clicking a pack opens its detail page', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto('/cards');

        await page.getByRole('link', { name: /^Open PANDORA 28,/ }).click();
        await expect(page).toHaveURL(/\/cards\/pack\/pandora-28$/);
        await expect(page.getByRole('heading', { level: 1, name: 'PANDORA 28' })).toBeVisible();
    });
});

test.describe('AC-8 / AC-9 My Collections', () => {
    test('signed out: asks to log in', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto('/cards');

        const section = page.getByRole('region', { name: 'My Collections' });
        await expect(section.getByText('Log in to see your collection')).toBeVisible();
        await expect(section.getByRole('button', { name: 'Log in' })).toBeVisible();
    });

    test('signed in: buyback offers come first, then owned cards by BBBV desc', async ({ page }) => {
        await setupCards(page, {
            handlers: {
                ...readyAccountHandlers(100),
                offers: () => ok({ offers: [ZACIAN_OFFER], pagination: { hasMore: false, offset: 0, limit: 20 } }),
                userCards: () =>
                    ok({ collection: OWNED_CARDS, pagination: { total: 2, limit: 20, offset: 0, hasMore: false } }),
            },
        });
        await page.goto('/cards');

        const section = page.getByRole('region', { name: 'My Collections' });
        const cells = section.getByRole('link');
        await expect.poll(() => ariaLabels(cells)).toEqual(['Art Rare #87 Zacian', 'Premium Mewtwo', 'Budget Pikachu']);

        // The offer cell: Community Offer %, Instant Price and BBBV; Accept + countdown on hover.
        // A cell is the stretched link's parent.
        const offerCell = section.getByRole('link', { name: 'Art Rare #87 Zacian' }).locator('..');
        await expect(offerCell).toContainText('85% Community Offer');
        await expect(offerCell).toContainText('Instant Price');
        await expect(offerCell).toContainText('$23.8');
        await offerCell.hover();
        await expect(offerCell.getByRole('button', { name: 'Accept buyback for $23.8' })).toBeVisible();
        await expect(offerCell.getByRole('button', { name: 'Accept buyback for $23.8' })).toHaveText(
            /Accept for \$23\.8/,
        );
        await expect(offerCell).toContainText(/Expires in:/);

        // Owned cards (no offer) only show the BBBV pill.
        const owned = section.getByRole('link', { name: 'Premium Mewtwo' }).locator('..');
        await expect(owned).toContainText('BBBV $99');
        await expect(owned.getByRole('button', { name: /Accept/ })).toHaveCount(0);

        // Header Cash comes from wallet/funding.
        await expect(page.getByRole('button', { name: /Cash\s*\$100/ })).toBeVisible();
    });

    test('signed in with no cards: empty state', async ({ page }) => {
        await setupCards(page, { handlers: readyAccountHandlers(100) });
        await page.goto('/cards');

        await expect(
            page.getByRole('region', { name: 'My Collections' }).getByText('You have no cards yet'),
        ).toBeVisible();
    });
});

test.describe('AC-11 error state', () => {
    test('a failed packs request shows Retry, which recovers', async ({ page }) => {
        const stubs = await setupCards(page, {
            signedOut: true,
            handlers: { packs: () => fail(500, 500) },
        });
        await page.goto('/cards');

        const liveGacha = page.getByRole('region', { name: 'Live Gacha' });
        // react-query retries 3 times with backoff before surfacing the error.
        await expect(liveGacha.getByRole('alert')).toContainText('Failed to load. Please try again.', {
            timeout: 20_000,
        });

        stubs.setHandler('packs', DEFAULT_RENAISS_HANDLERS.packs!);
        await liveGacha.getByRole('button', { name: 'Retry' }).click();
        await expect(liveGacha.getByRole('link', { name: /^Open PANDORA 28,/ })).toBeVisible();
        await expect(liveGacha.getByRole('alert')).toHaveCount(0);
    });
});
