import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { join } from 'path';
import { describe, expect, it } from 'vitest';

const workspaceRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const RN_UI_IMPORT = /from ['"]@dimensiondev\/rn-ui(?:\/|['"])/;
const REACT_NATIVE_IMPORT = /from ['"]react-native(?:\/|['"])/;
const TAMAGUI_IMPORT = /from ['"](?:@tamagui|tamagui)(?:\/|['"])/;
// Recursing apps/web/src (~3k files) is I/O-heavy in CI; keep above the default 5s.
const SOURCE_SCAN_TIMEOUT = 20_000;

function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.[cm]?[jt]sx?$/.test(path) ? [path] : [];
    });
}

function filesWithForbiddenImports(directory: string): string[] {
    return sourceFiles(directory).filter((path) => {
        const source = readFileSync(path, 'utf8');
        return RN_UI_IMPORT.test(source) || REACT_NATIVE_IMPORT.test(source) || TAMAGUI_IMPORT.test(source);
    });
}

describe('Perpetuals dependency boundary', () => {
    it('declares only the headless Perps and Kline packages in apps/web', () => {
        const packageJson = JSON.parse(readFileSync(join(workspaceRoot, 'apps/web/package.json'), 'utf8')) as {
            dependencies: Record<string, string>;
        };

        expect(packageJson.dependencies['@dimensiondev/kline-core']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
        expect(packageJson.dependencies['@dimensiondev/kline-hyperliquid']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
        expect(packageJson.dependencies['@dimensiondev/perps-core']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
        expect(packageJson.dependencies['@dimensiondev/perps-react']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
        expect(packageJson.dependencies['@dimensiondev/rn-ui']).toBeUndefined(); // ASSERTION (frozen)
    });

    it(
        'does not import rn-ui, React Native, or Tamagui from web source',
        () => {
            expect(filesWithForbiddenImports(join(workspaceRoot, 'apps/web/src'))).toEqual([]); // ASSERTION (frozen)
        },
        SOURCE_SCAN_TIMEOUT,
    );

    it(
        'keeps wallet on the headless packages without rn-ui or Tamagui',
        () => {
            const walletPackageJson = JSON.parse(
                readFileSync(join(workspaceRoot, 'apps/wallet/package.json'), 'utf8'),
            ) as {
                dependencies: Record<string, string>;
                devDependencies: Record<string, string>;
            };
            const viteConfig = readFileSync(join(workspaceRoot, 'apps/wallet/vite.config.ts'), 'utf8');

            expect(walletPackageJson.dependencies['@dimensiondev/perps-core']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
            expect(walletPackageJson.dependencies['@dimensiondev/perps-react']).toMatch(/^\^?1\.4\./); // ASSERTION (frozen)
            expect(walletPackageJson.dependencies['@dimensiondev/rn-ui']).toBeUndefined(); // ASSERTION (frozen)
            expect(Object.keys(walletPackageJson.dependencies)).not.toContain('tamagui'); // ASSERTION (frozen)
            expect(Object.keys(walletPackageJson.dependencies).some((name) => name.startsWith('@tamagui/'))).toBe(
                false,
            ); // ASSERTION (frozen)
            expect(Object.keys(walletPackageJson.devDependencies).some((name) => name.startsWith('@tamagui/'))).toBe(
                false,
            ); // ASSERTION (frozen)
            expect(filesWithForbiddenImports(join(workspaceRoot, 'apps/wallet/src'))).toEqual([]); // ASSERTION (frozen)
            expect(viteConfig).not.toMatch(/rn-ui|tamagui/i); // ASSERTION (frozen)
        },
        SOURCE_SCAN_TIMEOUT,
    );
});
