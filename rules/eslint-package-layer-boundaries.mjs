/**
 * Workspace package dependency layers.
 *
 *   Base – @dimensiondev/enums: plain enums, imports nothing from the workspace,
 *     importable from every layer (utils and constants need it).
 *   Layer 0 – Foundation (base only): utils, types, assets, icons, ai-client-tools, design, md5, perps, renaiss,
 *     short-link.
 *   Layer 1 – Core packages (base + Layer 0): ai-quota, constants, envs, exception-tracker, hooks,
 *     i18n, iframe-bridge, markup, native-bridge, orb-chat, polymarket, singleton-modal.
 *   Layer 1.5 – Composite packages (base + Layer 0 + Layer 1): ui, auth, campaign, miniapps, web3.
 *     Only apps/* and other Layer 1.5 packages may depend on them. ui additionally is limited to
 *     Tailwind apps, see docs/adr/0005-ui-package-layer-tier.md, 0007, 0008, 0009; the tier itself
 *     is generalised in docs/adr/0010-assign-every-package-a-layer.md.
 *   Layer 2 – Applications (everything).
 *
 * Packages must not import "sideways" into a sibling package of the same layer (except base).
 * Move shared logic down to @dimensiondev/utils or @dimensiondev/types.
 */
export const LAYER_BASE_PACKAGES = ['@dimensiondev/enums'];
export const LAYER_0_PACKAGES = [
    '@dimensiondev/utils',
    '@dimensiondev/types',
    '@dimensiondev/assets',
    '@dimensiondev/icons',
    '@dimensiondev/ai-client-tools',
    '@dimensiondev/design',
    '@dimensiondev/md5',
    '@dimensiondev/perps',
    '@dimensiondev/renaiss',
    '@dimensiondev/short-link',
    '@dimensiondev/telemetry-dictionary',
];
export const LAYER_1_PACKAGES = [
    '@dimensiondev/ai-quota',
    '@dimensiondev/constants',
    '@dimensiondev/envs',
    '@dimensiondev/exception-tracker',
    '@dimensiondev/hooks',
    '@dimensiondev/i18n',
    '@dimensiondev/iframe-bridge',
    '@dimensiondev/markup',
    '@dimensiondev/native-bridge',
    '@dimensiondev/orb-chat',
    '@dimensiondev/polymarket',
    '@dimensiondev/singleton-modal',
];
export const LAYER_1_5_PACKAGES = [
    '@dimensiondev/auth',
    '@dimensiondev/campaign',
    '@dimensiondev/miniapps',
    '@dimensiondev/ui',
    '@dimensiondev/web3',
];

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
    ...LAYER_BASE_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        // Base packages import nothing from the workspace.
        disallowed: [...LAYER_0_PACKAGES, ...LAYER_1_PACKAGES, ...LAYER_1_5_PACKAGES],
    })),
    ...LAYER_0_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        disallowed: [...LAYER_0_PACKAGES.filter((p) => p !== pkg), ...LAYER_1_PACKAGES, ...LAYER_1_5_PACKAGES],
    })),
    ...LAYER_1_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        disallowed: [...LAYER_1_PACKAGES.filter((p) => p !== pkg), ...LAYER_1_5_PACKAGES],
    })),
    ...LAYER_1_5_PACKAGES.map((pkg) => ({
        srcDir: `packages/${pkg.replace('@dimensiondev/', '')}/src`,
        // May import base, Layer 0 and Layer 1 freely; only apps/* and other Layer 1.5 packages depend on it.
        disallowed: [],
    })),
].map(({ srcDir, disallowed }) => ({
    files: [`${srcDir}/**/*.{ts,tsx,js,jsx}`],
    rules: {
        'no-restricted-imports': packageBoundaryRule(disallowed),
    },
}));
