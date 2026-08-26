import { formatter } from '@lingui/format-po-gettext';

/**
 * English-only catalog for this dev-only component catalog. Extracts from
 * this app's own src plus packages/ui/src (the two sources this app renders)
 * — not apps/web's own catalog, which stays the single source of truth for
 * real translations (see #9745). This exists purely so <Trans>/t
 * interpolation (ICU) works correctly here; without a compiled catalog,
 * lingui can only fall back to literal source text for non-interpolated
 * messages.
 */
/** @type {import('@lingui/conf').LinguiConfig} */
export default {
    locales: ['en'],
    sourceLocale: 'en',
    compileNamespace: 'ts',
    catalogs: [
        {
            path: 'src/locales/{locale}/messages',
            include: ['src/**', '../../packages/ui/src/**'],
        },
    ],
    orderBy: 'messageId',
    format: formatter({
        origins: false,
        lineNumbers: false,
        disableSelectWarning: true,
        mergePlurals: false,
    }),
};
