import { expect, test } from './fixtures';
import { CARD_0_TOKEN_ID, setupCards, skipUnlessCardsEnabled } from './fixtures/cards';

/**
 * FW-8221 Card Detail (`/cards/card/:tokenId`).
 *
 * Caveat: the page fetches `cards/:tokenId` on the server (`getCardPageData`) and hands the result
 * to the client as initial data, so the happy path reads the real api-dev testnet card-0 (the same
 * payload as the stub below); page.route cannot intercept server-side fetches. The stub keeps a
 * client-side refetch consistent with it.
 */

test.beforeEach(async ({ request }) => {
    await skipUnlessCardsEnabled(request);
});

test.describe('AC-28 / AC-30 / AC-31 card detail', () => {
    test('title, BBBV/FMV, owner, copyable ids and Card Details rows', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        await page.goto(`/cards/card/${CARD_0_TOKEN_ID}`);

        await expect(page.getByRole('heading', { level: 1, name: '#069 Wimpod' })).toBeVisible();
        await expect(
            page.getByRole('heading', { name: 'PSA 10 Gem Mint 2023 Pokemon Japanese Sv4k-Ancient Roar #069 Wimpod' }),
        ).toBeVisible();
        await expect(page.getByText('Pokemon Japanese Sv4k-Ancient Roar').first()).toBeVisible();
        // No BBBV in the detail payload: the FMV pill stands in.
        await expect(page.getByText(/FMV\s*\$30\.72/)).toBeVisible();

        await expect(page.getByText('Owned by')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Copy address' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Copy token ID' })).toHaveText('101453...9579');

        await expect(page.getByRole('heading', { name: 'Card Details' })).toBeVisible();
        const details = page.locator('dl').filter({ has: page.getByText('Character Name') });
        // The real testnet payload lost its `type` field in October 2026, so the Type row is
        // optional here: the page renders it only when the backend sends a value.
        await expect(details.locator('dt').first()).toHaveText(/^(Type|Language)$/);
        const withoutType = (locator: ReturnType<typeof details.locator>) =>
            locator.filter({ hasNotText: /^(Type|Pokemon)$/ });
        const rows: Array<[string, string]> = [
            ['Language', 'Japanese'],
            ['Character Name', 'Wimpod'],
            ['Grader', 'PSA'],
            ['Grade', '10 Gem Mint'],
            ['Set', 'Pokemon Japanese Sv4k-Ancient Roar'],
            ['Year', '2023'],
            ['Serial', 'PSA142534995'],
            ['Card Number', '069'],
        ];
        await expect(withoutType(details.locator('dt'))).toHaveText(rows.map(([label]) => label));
        await expect(withoutType(details.locator('dd'))).toHaveText(rows.map(([, value]) => value));
        // Only rows with a value render.
        await expect(details.getByText('Variation')).toHaveCount(0);
    });

    test('Share copies the card link', async ({ page }) => {
        await page.addInitScript(() => {
            const copied: string[] = [];
            Object.defineProperty(window, '__copiedTexts', { value: copied });
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: {
                    writeText: async (text: string) => {
                        copied.push(text);
                    },
                    readText: async () => copied.at(-1) ?? '',
                },
            });
        });
        await setupCards(page, { signedOut: true });
        await page.goto(`/cards/card/${CARD_0_TOKEN_ID}`);

        await page.getByRole('button', { name: 'Share' }).click();
        await expect(page.getByText('Copied')).toBeVisible();
        const copied = await page.evaluate(() => (window as unknown as { __copiedTexts: string[] }).__copiedTexts);
        expect(copied.at(-1)).toContain(`/cards/card/${CARD_0_TOKEN_ID}`);
    });
});

test.describe('AC-32 not found', () => {
    test('an invalid token id renders the not-found page', async ({ page }) => {
        await setupCards(page, { signedOut: true });
        // notFound() inside the page's Suspense boundary is a soft 404 (HTTP 200 + the not-found
        // view), the same as the other detail pages.
        await page.goto('/cards/card/not-a-token');

        await expect(page.getByText('No card found.')).toBeVisible();
    });
});
