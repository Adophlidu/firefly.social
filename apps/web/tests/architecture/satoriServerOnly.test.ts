import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { join, relative } from 'path';
import { describe, expect, it } from 'vitest';

// satori (yoga + harfbuzz wasm) and @napi-rs/image (native) must only run on the server: shipping
// satori to the browser means compiling wasm there, which needs a CSP 'wasm-unsafe-eval' and a
// self-hosted hb.wasm. The Polymarket share card renders via /api/polymarket/share-image instead.
const srcRoot = fileURLToPath(new URL('../../src/', import.meta.url));
const SERVER_ONLY_PACKAGE = /^\s*import\s+(?!type\b)[^;]*?from\s+['"](?:satori|@napi-rs\/image)['"]/m;
const INTERNAL_IMPORT = /(?:^\s*import\s+(?!type\b)[^;]*?from\s+|import\()\s*['"]#\/([^'"]+)\.js['"]/gm;
// Client-facing layers; a file here must never reach satori. createRedPacketImage is server-only
// (used by /api/rp) despite living next to the red packet components.
const CLIENT_LAYER = /^(components|hooks|modals|providers|store|contexts)\//;
const ALLOWED_IN_CLIENT_LAYER = new Set(['components/RedPacket/createRedPacketImage.tsx']);
const SOURCE_SCAN_TIMEOUT = 20_000;

function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.[jt]sx?$/.test(path) ? [path] : [];
    });
}

function resolveInternal(specifier: string): string | null {
    for (const extension of ['.ts', '.tsx']) {
        const path = join(srcRoot, `${specifier}${extension}`);
        if (existsSync(path)) return path;
    }
    return null;
}

/** Every source file that (transitively, via value or dynamic imports) pulls in satori or @napi-rs/image. */
function filesReachingServerOnlyPackages(): Map<string, string> {
    const sources = new Map(sourceFiles(srcRoot).map((path) => [path, readFileSync(path, 'utf8')]));
    const importers = new Map<string, Set<string>>();
    for (const [path, source] of sources) {
        for (const match of source.matchAll(INTERNAL_IMPORT)) {
            const target = resolveInternal(match[1]);
            if (!target) continue;
            if (!importers.has(target)) importers.set(target, new Set());
            importers.get(target)!.add(path);
        }
    }

    const reached = new Map<string, string>();
    const queue = [...sources].filter(([, source]) => SERVER_ONLY_PACKAGE.test(source)).map(([path]) => path);
    for (const path of queue) reached.set(path, 'satori / @napi-rs/image');
    while (queue.length) {
        const path = queue.shift()!;
        for (const importer of importers.get(path) ?? []) {
            if (reached.has(importer)) continue;
            reached.set(importer, relative(srcRoot, path));
            queue.push(importer);
        }
    }
    return reached;
}

describe('satori server-only boundary', () => {
    it(
        'keeps satori and @napi-rs/image out of client components and client layers',
        () => {
            const violations = [...filesReachingServerOnlyPackages()]
                .map(([path, via]) => ({ file: relative(srcRoot, path), via, source: readFileSync(path, 'utf8') }))
                .filter(
                    ({ file, source }) =>
                        /^\s*['"]use client['"]/.test(source) ||
                        (CLIENT_LAYER.test(file) && !ALLOWED_IN_CLIENT_LAYER.has(file)),
                )
                .map(({ file, via }) => `${file} (via ${via})`);

            expect(violations).toEqual([]);
        },
        SOURCE_SCAN_TIMEOUT,
    );
});
