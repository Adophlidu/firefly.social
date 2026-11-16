import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname as useNextPathname } from 'next/navigation.js';

/**
 * Locale-agnostic `usePathname`, the only way apps/web client code reads the pathname.
 *
 * The proxy rewrites every request to `/{locale}/...`, and statically prerendered pages are
 * server-rendered under that rewritten route. Next's own hook therefore returns `/en/settings`
 * during SSR while the browser (and the hydrated client) sees the bare `/settings`. Matching routes
 * on the raw value makes SSR and hydration disagree (React #418), and React does not patch attribute
 * mismatches. Stripping the locale prefix gives the same value on both sides. On the client the
 * value is normally bare already; the exception is a visitor who opened a locale-prefixed URL
 * (`/zh-Hans/...`), which the proxy serves without redirecting. For them this hook also returns the
 * bare path, so hrefs and `router.replace` targets built from it drop the prefix, like every link
 * in the app already does.
 *
 * ESLint (`rules/eslint-next-navigation-boundary.mjs`) forbids Next's raw `usePathname` everywhere
 * else in apps/web; this file is the one exemption. Code that needs the locale reads it from
 * `useLocale()`, not from the pathname.
 */
export function usePathname(): string {
    return stripLocalePathname(useNextPathname());
}
