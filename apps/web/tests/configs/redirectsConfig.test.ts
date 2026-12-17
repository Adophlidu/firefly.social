import { Locale } from '@dimensiondev/enums';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

type Redirect = { source: string; destination: string; permanent: boolean };

const { redirectsConfig } = (await import(
    pathToFileURL(resolve(process.cwd(), '.next-config/redirects.config.ts')).href
)) as { redirectsConfig: () => Promise<Redirect[]> };

const redirects = await redirectsConfig();

describe('redirectsConfig', () => {
    test('retires /world-cup-feed to the default Discover feed', () => {
        expect(redirects).toContainEqual({
            source: '/world-cup-feed',
            destination: '/posts',
            permanent: true,
        });
    });

    test('retires /world-cup-feed for every locale-prefixed URL', () => {
        // `proxy.ts` returns early for locale-prefixed paths, so the middleware
        // redirect chain never runs for them — they need their own entry here.
        const localized = redirects.find((x) => x.source.endsWith('/world-cup-feed') && x.source.includes(':locale'));

        expect(localized).toBeDefined();
        expect(localized?.destination).toBe('/:locale/posts');
        expect(localized?.permanent).toBe(true);

        // The inline locale group must stay in sync with the Locale enum.
        const group = localized?.source.match(/^\/:locale\(([^)]+)\)\//)?.[1];
        expect(group?.split('|').sort()).toEqual(Object.values(Locale).sort());
    });

    test('keeps wrapped-2026 on the exclusive event route', () => {
        expect(redirects.some((redirect) => redirect.source.includes('wrapped-2026'))).toBe(false);
    });
});
