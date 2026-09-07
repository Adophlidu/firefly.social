/**
 * Workspace package dependency layers.
 *
 *   Layer 0 – Foundation (no @dimensiondev deps):
 *     utils · types · assets · client-tools · perps
 *
 *   Layer 1 – Core packages (may only import Layer 0):
 *     constants · envs · exception-tracker · hooks
 *     iframe-bridge · native-bridge · orb-chat · singleton-modal · rn-ui
 *
 *   Layer 1.5 – @dimensiondev/ui (may import Layer 0 + Layer 1):
 *     ui — see docs/adr/0005-ui-package-layer-tier.md. Only Tailwind apps
 *     (web, ui, chat, dm) may depend on it; it must not be imported by any
 *     Layer 0 or Layer 1 package. See docs/adr/0007-allow-chat-to-import-ui.md.
 *
 *   Layer 2 – Applications (may import Layer 0 + Layer 1 + Layer 1.5):
 *     apps/web · apps/ui · apps/chat · apps/dm
 *     apps/wallet (Layer 0 + Layer 1 only — never @dimensiondev/ui, see CLAUDE.md's Tamagui boundary)
 *
 * Packages must not import "sideways" into a sibling Layer 1 package.
 * Move shared logic down to @dimensiondev/utils or @dimensiondev/types.
 */
const LAYER_0_PACKAGES = [
    '@dimensiondev/utils',
    '@dimensiondev/types',
    '@dimensiondev/assets',
    '@dimensiondev/client-tools',
    '@dimensiondev/perps',
];
const LAYER_1_PACKAGES = [
    '@dimensiondev/constants',
    '@dimensiondev/envs',
    '@dimensiondev/exception-tracker',
    '@dimensiondev/hooks',
    '@dimensiondev/iframe-bridge',
    '@dimensiondev/markup',
    '@dimensiondev/native-bridge',
    '@dimensiondev/orb-chat',
    '@dimensiondev/singleton-modal',
];
const LAYER_1_5_PACKAGES = ['@dimensiondev/ui'];

/** Returns a no-restricted-imports rule config that blocks the given package names. */
function packageBoundaryRule(disallowed) {
    if (disallowed.length === 0) return ['error'];
    return [
        'error',
        {
            patterns: disallowed.map((pkg) => ({
                group: [pkg, `${pkg}/*`],
                message: `Package boundary violation: '${pkg}' cannot be imported from this layer. Move shared logic to @dimensiondev/utils or @dimensiondev/types.`,
            })),
        },
    ];
}

/**
 * One ESLint config object per workspace package, scoped to its src directory.
 * Overrides the baseline no-restricted-imports with layer-aware restrictions.
 */
export const packageBoundaryConfigs = [
    {
        srcDir: 'packages/utils/src',
        disallowed: [
            ...LAYER_0_PACKAGES.filter((p) => p !== '@dimensiondev/utils'),
            ...LAYER_1_PACKAGES,
            ...LAYER_1_5_PACKAGES,
        ],
    },
    {
        srcDir: 'packages/types/src',
        disallowed: [
            ...LAYER_0_PACKAGES.filter((p) => p !== '@dimensiondev/types'),
            ...LAYER_1_PACKAGES,
            ...LAYER_1_5_PACKAGES,
        ],
    },
    ...LAYER_1_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        disallowed: [...LAYER_1_PACKAGES.filter((p) => p !== pkg), ...LAYER_1_5_PACKAGES],
    })),
    ...LAYER_1_5_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        // May import Layer 0 + Layer 1 freely; only apps/* may depend on it in the other direction.
        disallowed: [],
    })),
].map(({ srcDir, disallowed }) => ({
    files: [`${srcDir}/**/*.{ts,tsx,js,jsx}`],
    rules: {
        'no-restricted-imports': packageBoundaryRule(disallowed),
    },
}));

/**
 * apps/wallet must never import @dimensiondev/ui — it's Tailwind-based, and apps/wallet's UI
 * comes exclusively through the Tamagui-based @dimensiondev/rn-ui (see CLAUDE.md's Tamagui
 * boundary and docs/adr/0005-ui-package-layer-tier.md). Exposed as raw `patterns` (not a full
 * no-restricted-imports rule entry) so eslint.config.mjs can merge it with the apps/wallet env
 * boundary into a single `no-restricted-imports` rule.
 */
export const walletUiBoundaryPatterns = LAYER_1_5_PACKAGES.map((pkg) => ({
    group: [pkg, `${pkg}/*`],
    message: `Package boundary violation: apps/wallet must not import '${pkg}' — it's Tailwind-based; apps/wallet's UI comes exclusively through the Tamagui-based @dimensiondev/rn-ui.`,
}));
