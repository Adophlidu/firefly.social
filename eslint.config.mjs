import nextPlugin from '@next/eslint-plugin-next';
import * as masknetPlugin from '@masknet/eslint-plugin';
import typescriptEslintEslintPlugin from '@typescript-eslint/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import-x';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';
import {
    sharedEslintPlugins,
    sharedEslintRulesWithoutRelativePaths,
    sharedReactTailwindSettings,
    tsParser,
} from './eslint.shared.mjs';
import {
    dmEnvsImportRestriction,
    walletEnvsImportRestriction,
    webEnvsImportRestriction,
} from './rules/eslint-envs-app-boundaries.mjs';
import { campaignBoundaryConfigs } from './rules/eslint-campaign-boundaries.mjs';
import { importArchitecturalLayerZones } from './rules/eslint-import-architecture-zones.mjs';
import modalShell from './rules/eslint-plugin-modal-shell.mjs';
import { webNavigationRestrictedPaths } from './rules/eslint-next-navigation-boundary.mjs';
import { packageBoundaryConfigs } from './rules/eslint-package-layer-boundaries.mjs';
import useClientNewline from './rules/eslint-plugin-use-client-newline.mjs';
import { walletStackLazyBoundaryConfigs } from './rules/eslint-wallet-stack-lazy-boundary.mjs';

export default defineConfig([
    {
        files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs'],
        plugins: {
            '@masknet': masknetPlugin,
        },
    },
    globalIgnores([
        '.github',
        '**/.next/**',
        '**/.output/**',
        '**/.vercel/**',
        '**/next-env.d.ts',
        'apps/**/dist/**',
        'apps/**/build/**',
        'apps/**/prebuilt/**',
        'apps/**/public/**',
        'apps/**/setups/**',
        'apps/**/scripts/**',
        'packages/**/scripts/**',
        // Design-token package: plain .cjs/.css artifacts with no tsconfig for the project service.
        'packages/design/**',
        'apps/**/src/polyfills',
        'apps/**/src/locales/**',
        // Panda CSS codegen output (apps/about `pnpm codegen`).
        'apps/about/src/styled-system/**',
        'packages/**/src/locales/**',
        'apps/**/.next-config/**',
        'apps/**/.vercel-config/**',
        'apps/**/test/**',
        'apps/**/tests/**',
        // apps/dm is new enough to have no legacy test-lint debt, so its suite is linted
        // like the rest of the app rather than being swallowed by the blanket ignore above.
        '!apps/dm/tests/**',
        'packages/**/__tests__/**',
        'packages/**/tests/**',
        'packages/**/*.test.{js,jsx,ts,tsx}',
        'packages/**/*.spec.{js,jsx,ts,tsx}',
        'workers/**/dist/**',
        'workers/**/types/**',
        '**/*.config.ts',
        '**/*.config.js',
        '**/*.config.cjs',
        // Shared tsdown build options — data only, spread by every package's tsdown.config.ts
        // (itself ignored as *.config.ts); no tsconfig covers the packages/ root.
        'packages/tsdown.base.ts',
        // Shared Tailwind color map — CJS data only, no package tsconfig for projectService.
        'packages/design/tailwind/**/*.cjs',
        '*.svg',
        'eslint.config.mjs',
        'eslint.shared.mjs',
        'vitest.config.ts',
        'setups',
        'rules',
        'e2e/**',
        'packages/**/dist',
        'packages/**/node_modules',
    ]),
    {
        files: ['apps/web/src/libs/LoggerNative.ts', 'apps/wallet/src/lib/LoggerNative.ts'],
        rules: {
            'no-console': 'off',
        },
    },
    {
        files: ['apps/web/**/*.{ts,tsx,js,jsx,mjs,cjs}', 'packages/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                // Monorepo: every Next app is a direct child of apps/. Glob picks up apps/web today and
                // future apps without editing this config. Non-Next workspaces under apps/ are fine as long
                // as at least one directory has app/ or pages/ (see @next/next/no-html-link-for-pages).
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/web/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
            tailwindcss: {
                ...sharedReactTailwindSettings.tailwindcss,
                config: 'apps/web/tailwind.config.cjs',
                // Scope CSS scanning to this app. Keep the plugin's default negations
                // (node_modules / dot dirs / dist / build) — overriding cssFiles drops them.
                cssFiles: ['apps/web/**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build'],
            },
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            // Architectural import boundaries (see rules/eslint-import-architecture-zones.mjs).
            'import-x/no-restricted-paths': [
                'error',
                {
                    zones: importArchitecturalLayerZones,
                },
            ],

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/web/src',
                },
            ],

            // Next.js core-web-vitals rules
            ...nextPlugin.configs['core-web-vitals'].rules,

            'no-restricted-imports': [
                'error',
                {
                    ...webEnvsImportRestriction[1],
                    paths: [
                        ...webNavigationRestrictedPaths,
                        {
                            name: '@lens-protocol/client',
                            allowTypeImports: true,
                            message:
                                'Only type imports are allowed from @lens-protocol/client; use the local Lens wrappers and enums for runtime values.',
                        },
                    ],
                },
            ],
        },
    },
    {
        // The navigation shim is the one place that reads Next's raw `usePathname`.
        files: ['apps/web/src/esm/navigation.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    ...webEnvsImportRestriction[1],
                    paths: webNavigationRestrictedPaths.filter(
                        ({ importNames }) => !importNames.includes('usePathname'),
                    ),
                },
            ],
        },
    },
    {
        files: ['apps/ui/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/ui/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
            tailwindcss: {
                ...sharedReactTailwindSettings.tailwindcss,
                config: 'apps/ui/tailwind.config.cjs',
                // Scope CSS scanning to this app. Keep the plugin's default negations
                // (node_modules / dot dirs / dist / build) — overriding cssFiles drops them.
                cssFiles: ['apps/ui/**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build'],
            },
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'import-x/no-restricted-paths': [
                'error',
                {
                    zones: importArchitecturalLayerZones,
                },
            ],

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/ui/src',
                },
            ],

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        files: ['apps/chat/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/chat/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
            tailwindcss: {
                ...sharedReactTailwindSettings.tailwindcss,
                config: 'apps/chat/tailwind.config.cjs',
                // Scope CSS scanning to this app. Keep the plugin's default negations
                // (node_modules / dot dirs / dist / build) — overriding cssFiles drops them.
                cssFiles: ['apps/chat/**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build'],
                whitelist: [...sharedReactTailwindSettings.tailwindcss.whitelist, 'overflow-anchor-none', 'breath-dot'],
            },
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/chat/src',
                },
            ],

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        files: ['apps/dm/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/dm/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
            tailwindcss: {
                ...sharedReactTailwindSettings.tailwindcss,
                config: 'apps/dm/tailwind.config.cjs',
                // Scope CSS scanning to this app. Keep the plugin's default negations
                // (node_modules / dot dirs / dist / build) — overriding cssFiles drops them.
                cssFiles: ['apps/dm/**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build'],
            },
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/dm/src',
                },
            ],

            'no-restricted-imports': ['error', { patterns: [...dmEnvsImportRestriction[1].patterns] }],
        },
    },
    {
        files: ['apps/hotpot/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/hotpot/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/hotpot/src',
                },
            ],

            // This app is on Tailwind v4's CSS-first config (src/app/globals.css), not the
            // v3 tailwind.config.cjs every other app uses. eslint-plugin-tailwindcss 3.18.2
            // still calls tailwindcss/resolveConfig internally regardless of settings, and
            // that export doesn't exist in v4, so it throws for any file these rules touch.
            'tailwindcss/no-custom-classname': 'off',
            'tailwindcss/enforces-shorthand': 'off',
            'tailwindcss/enforces-negative-arbitrary-values': 'off',
            'tailwindcss/migration-from-tailwind-2': 'off',
            'tailwindcss/no-contradicting-classname': 'off',
            'tailwindcss/no-unnecessary-arbitrary-value': 'off',

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        files: ['apps/lol-worlds-2026/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/lol-worlds-2026/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/lol-worlds-2026/src',
                },
            ],

            // This app is on Tailwind v4's CSS-first config (src/app/globals.css), not the
            // v3 tailwind.config.cjs every other app uses. eslint-plugin-tailwindcss 3.18.2
            // still calls tailwindcss/resolveConfig internally regardless of settings, and
            // that export doesn't exist in v4, so it throws for any file these rules touch.
            'tailwindcss/no-custom-classname': 'off',
            'tailwindcss/enforces-shorthand': 'off',
            'tailwindcss/enforces-negative-arbitrary-values': 'off',
            'tailwindcss/migration-from-tailwind-2': 'off',
            'tailwindcss/no-contradicting-classname': 'off',
            'tailwindcss/no-unnecessary-arbitrary-value': 'off',

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        files: ['apps/cs2-major-2026/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/cs2-major-2026/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/cs2-major-2026/src',
                },
            ],

            // This app is on Tailwind v4's CSS-first config (src/app/globals.css), not the
            // v3 tailwind.config.cjs every other app uses. eslint-plugin-tailwindcss 3.18.2
            // still calls tailwindcss/resolveConfig internally regardless of settings, and
            // that export doesn't exist in v4, so it throws for any file these rules touch.
            'tailwindcss/no-custom-classname': 'off',
            'tailwindcss/enforces-shorthand': 'off',
            'tailwindcss/enforces-negative-arbitrary-values': 'off',
            'tailwindcss/migration-from-tailwind-2': 'off',
            'tailwindcss/no-contradicting-classname': 'off',
            'tailwindcss/no-unnecessary-arbitrary-value': 'off',

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        files: ['apps/campaigns/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/campaigns/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/campaigns/src',
                },
            ],

            // This app is on Tailwind v4's CSS-first config (each campaign's theme.css), not the
            // v3 tailwind.config.cjs every other app uses. eslint-plugin-tailwindcss 3.18.2
            // still calls tailwindcss/resolveConfig internally regardless of settings, and
            // that export doesn't exist in v4, so it throws for any file these rules touch.
            'tailwindcss/no-custom-classname': 'off',
            'tailwindcss/enforces-shorthand': 'off',
            'tailwindcss/enforces-negative-arbitrary-values': 'off',
            'tailwindcss/migration-from-tailwind-2': 'off',
            'tailwindcss/no-contradicting-classname': 'off',
            'tailwindcss/no-unnecessary-arbitrary-value': 'off',

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    ...campaignBoundaryConfigs,
    {
        files: ['apps/about/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
            '@next/next': nextPlugin,
            'use-client-newline': useClientNewline,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            next: {
                rootDir: 'apps/*',
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/about/tsconfig.eslint.json',
                },
                node: true,
            },
            ...sharedReactTailwindSettings,
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'use-client-newline/require-newline-after-use-client': 'warn',

            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/about/src',
                },
            ],

            // This app is styled with Panda CSS, not Tailwind.
            'tailwindcss/no-custom-classname': 'off',
            'tailwindcss/enforces-shorthand': 'off',
            'tailwindcss/enforces-negative-arbitrary-values': 'off',
            'tailwindcss/migration-from-tailwind-2': 'off',
            'tailwindcss/no-contradicting-classname': 'off',
            'tailwindcss/no-unnecessary-arbitrary-value': 'off',

            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },
    {
        // The root layout and not-found are the two files that gate ISR/CDN caching for the whole
        // site: pulling a dynamic request API (cookies/headers via next/headers) into either one
        // opts every route into per-request dynamic rendering. Keep them free of next/headers.
        files: ['apps/web/src/app/not-found.tsx', 'apps/web/src/app/layout.tsx'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'next/headers',
                            message:
                                'Dynamic request APIs in the root layout/not-found force every route to dynamic rendering and disable ISR site-wide.',
                        },
                        {
                            name: 'next/headers.js',
                            message:
                                'Dynamic request APIs in the root layout/not-found force every route to dynamic rendering and disable ISR site-wide.',
                        },
                    ],
                },
            ],
        },
    },
    {
        files: [
            'packages/**/*.{ts,tsx,js,jsx,mjs,cjs}',
            'apps/web/src/services/**/*.{ts,tsx,js,jsx,mjs,cjs}',
            // apps/dm has no exception tracker of its own; console *is* its diagnostics sink.
            'apps/dm/src/lib/logger.ts',
        ],
        rules: {
            'no-console': 'off',
        },
    },
    {
        files: ['apps/wallet/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: {
            ...sharedEslintPlugins,
        },

        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'script',

            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        settings: {
            ...sharedReactTailwindSettings,
            tailwindcss: {
                ...sharedReactTailwindSettings.tailwindcss,
                config: 'apps/wallet/tailwind.config.cjs',
                // Scope CSS scanning to this app. Keep the plugin's default negations
                // (node_modules / dot dirs / dist / build) — overriding cssFiles drops them.
                cssFiles: ['apps/wallet/**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build'],
            },
            'import-x/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './apps/wallet/tsconfig.eslint.json',
                },
                node: true,
            },
        },
        rules: {
            ...sharedEslintRulesWithoutRelativePaths,
            'no-relative-import-paths/no-relative-import-paths': [
                'warn',
                {
                    prefix: '#',
                    rootDir: 'apps/wallet/src',
                },
            ],

            // apps/wallet may import @dimensiondev/ui (docs/adr/0009-allow-wallet-to-import-ui.md);
            // only the @dimensiondev/envs boundary is restricted here.
            'no-restricted-imports': walletEnvsImportRestriction,
        },
    },

    // Cloudflare Workers — TypeScript-aware lint without React/Tailwind rules.
    {
        files: ['workers/**/*.ts'],
        plugins: {
            '@typescript-eslint': typescriptEslintEslintPlugin,
            'import-x': importPlugin,
            'simple-import-sort': simpleImportSort,
            'unused-imports': unusedImports,
        },
        languageOptions: {
            parser: tsParser,
            ecmaVersion: 'latest',
            sourceType: 'module',
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        rules: {
            'default-case-last': 'error',
            eqeqeq: 'error',
            'no-console': 'off',
            'no-constant-condition': 'warn',
            'no-debugger': 'warn',
            'no-duplicate-case': 'error',
            'no-multiple-empty-lines': ['error', { max: 1, maxEOF: 1, maxBOF: 0 }],
            'no-restricted-imports': ['error'],
            'no-return-await': 'error',
            'no-self-compare': 'error',
            'no-unused-vars': 'off',
            'prefer-const': 'warn',
            'object-shorthand': 'warn',
            'unused-imports/no-unused-imports': 'error',
            'simple-import-sort/imports': 'error',
            'simple-import-sort/exports': 'error',
            'import-x/first': 'error',
            'import-x/newline-after-import': 'error',
            'import-x/no-duplicates': 'error',
            '@typescript-eslint/no-unused-vars': [
                'warn',
                {
                    args: 'after-used',
                    argsIgnorePattern: '^_',
                    vars: 'all',
                    varsIgnorePattern: '^_',
                    caughtErrors: 'all',
                    caughtErrorsIgnorePattern: '^_',
                    destructuredArrayIgnorePattern: '^_',
                },
            ],
            '@typescript-eslint/consistent-type-imports': [
                'warn',
                { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
            ],
            '@typescript-eslint/no-import-type-side-effects': 'error',
            '@typescript-eslint/array-type': ['warn', { default: 'array-simple' }],
            '@typescript-eslint/consistent-type-definitions': ['warn', 'interface'],
            '@typescript-eslint/no-inferrable-types': ['error', { ignoreParameters: false }],
            '@typescript-eslint/prefer-optional-chain': 'warn',
            '@typescript-eslint/prefer-string-starts-ends-with': 'warn',
            '@masknet/require-project-reference': 'error',
        },
    },

    // Project Service selects each source file's nearest main tsconfig so project references remain visible.
    {
        files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
        ignores: ['packages/**/__tests__/**', 'packages/**/*.test.{ts,tsx}', 'packages/**/*.spec.{ts,tsx}'],
        languageOptions: {
            parser: tsParser,
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: false,
            },
        },
        rules: {
            '@masknet/require-project-reference': 'error',
        },
    },

    // Modal title bars come from the shared shell (see rules/eslint-plugin-modal-shell.mjs).
    {
        files: ['apps/*/src/**/*.tsx', 'packages/*/src/**/*.tsx'],
        plugins: {
            'modal-shell': modalShell,
        },
        rules: {
            'modal-shell/no-hand-rolled-header': 'error',
        },
    },

    // Package boundary rules — one config per workspace package (see rules/eslint-package-layer-boundaries.mjs).
    // These override the baseline no-restricted-imports for each package's src directory.
    ...packageBoundaryConfigs,

    // Wallet stack laziness — raw dynamic imports of configs/wagmiClient.ts / configs/appkit.ts
    // outside the loader funnel re-eagerize the wallet stack on every page
    // (see rules/eslint-wallet-stack-lazy-boundary.mjs for the Turbopack mechanism).
    ...walletStackLazyBoundaryConfigs,
]);
