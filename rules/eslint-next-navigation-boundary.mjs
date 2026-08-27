/**
 * `useRouter` must be imported from `@bprogress/next`, whose router drives the top
 * loading progress bar on `router.push` / `router.replace`. Importing `useRouter`
 * from `next/navigation` silently drops the progress bar on programmatic navigation.
 *
 * Every other `next/navigation` export (`notFound`, `redirect`, `usePathname`,
 * `useSearchParams`, …) should be imported from `next/navigation.js` directly.
 *
 * Exposed as raw `paths` so eslint.config.mjs can merge it into the single
 * `no-restricted-imports` rule for apps/web.
 */
const message = "Import `useRouter` from '@bprogress/next' — its router drives the top progress bar.";

export const webNavigationRestrictedPaths = [
    { name: 'next/navigation', importNames: ['useRouter'], message },
    { name: 'next/navigation.js', importNames: ['useRouter'], message },
    { name: 'next/dist/client/components/navigation.js', importNames: ['useRouter'], message },
];
