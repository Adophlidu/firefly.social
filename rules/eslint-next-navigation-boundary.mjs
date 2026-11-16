/**
 * `useRouter` must be imported from `@bprogress/next`, whose router drives the top
 * loading progress bar on `router.push` / `router.replace`. Importing `useRouter`
 * from `next/navigation` silently drops the progress bar on programmatic navigation.
 *
 * `usePathname` must be imported from `#/esm/navigation.js`. Statically prerendered pages are
 * server-rendered under the `/[locale]/...` route the proxy rewrites to, so Next's own hook returns
 * `/en/explore/...` during SSR while the hydrated client sees the bare URL; route matching on the raw
 * value then disagrees between SSR and hydration (React #418). The shim strips the locale prefix on
 * both sides and is the only file eslint.config.mjs exempts from this restriction.
 *
 * Every other `next/navigation` export (`notFound`, `redirect`, `useSearchParams`, …) should be
 * imported from `next/navigation.js` directly.
 *
 * Exposed as raw `paths` so eslint.config.mjs can merge it into the single
 * `no-restricted-imports` rule for apps/web.
 */
const routerMessage = "Import `useRouter` from '@bprogress/next' — its router drives the top progress bar.";
const pathnameMessage =
    "Import `usePathname` from '#/esm/navigation.js' — it strips the locale prefix prerendered pages carry during SSR.";

const nextNavigationModules = [
    'next/navigation',
    'next/navigation.js',
    'next/dist/client/components/navigation',
    'next/dist/client/components/navigation.js',
];

export const webNavigationRestrictedPaths = nextNavigationModules.flatMap((name) => [
    { name, importNames: ['useRouter'], message: routerMessage },
    { name, importNames: ['usePathname'], message: pathnameMessage },
]);
