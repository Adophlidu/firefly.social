/**
 * Each app must use its own @dimensiondev/envs entry point so wallet and web
 * env schemas stay isolated.
 */

/** @type {import('eslint').Linter.RuleEntry} */
export const walletEnvsImportRestriction = [
    'error',
    {
        patterns: [
            {
                group: ['@dimensiondev/envs/web', '@dimensiondev/envs/web/*'],
                message:
                    'apps/wallet must import environment config from @dimensiondev/envs/wallet, not @dimensiondev/envs/web.',
            },
        ],
    },
];

/**
 * apps/dm is a browser-only Vite bundle with no server runtime, so it cannot use the
 * Next-oriented ./web entry (that one reads process.env at module scope and throws
 * "process is not defined" in the browser). It gets its own import.meta.env-based ./dm entry.
 * @type {import('eslint').Linter.RuleEntry}
 */
export const dmEnvsImportRestriction = [
    'error',
    {
        patterns: [
            {
                group: [
                    '@dimensiondev/envs/web',
                    '@dimensiondev/envs/web/*',
                    '@dimensiondev/envs/wallet',
                    '@dimensiondev/envs/wallet/*',
                ],
                message:
                    'apps/dm must import environment config from @dimensiondev/envs/dm — ./web reads process.env at module scope and breaks in the browser bundle.',
            },
        ],
    },
];

/** @type {import('eslint').Linter.RuleEntry} */
export const webEnvsImportRestriction = [
    'error',
    {
        patterns: [
            {
                group: ['@dimensiondev/envs/wallet', '@dimensiondev/envs/wallet/*'],
                message:
                    'apps/web must import environment config from @dimensiondev/envs/web, not @dimensiondev/envs/wallet.',
            },
        ],
    },
];
