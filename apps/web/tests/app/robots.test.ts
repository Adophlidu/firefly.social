import { describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/constants', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/constants')>()),
    IS_PRODUCTION: true,
}));

const { default: robots } = await import('#/app/robots.js');

describe('robots (production)', () => {
    const [rule] = [robots().rules].flat();

    test('keeps OG images crawlable for card bots while /api stays blocked', () => {
        expect(rule.allow).toContain('/api/og/');
        expect(rule.disallow).toContain('/api');
    });

    test('does not block /search, so crawlers can read its noindex', () => {
        expect(rule.disallow).not.toContain('/search');
    });

    test('keeps post, profile, polymarket and club pages out of the crawl', () => {
        expect(rule.disallow).toEqual(expect.arrayContaining(['/post/*', '/profile/*', '/polymarket/*', '/club/*']));
    });

    test('advertises the sitemap', () => {
        expect(robots().sitemap).toBe('https://firefly.social/sitemap/index.xml');
    });
});
