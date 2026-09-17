import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { join } from 'path';
import { describe, expect, it } from 'vitest';

/**
 * `controllers/dispatchModalEvent.ts` decides which deferred host to mount
 * before re-dispatching an open, from hand-written sets of modal names. A
 * modal rendered by a host but missing from its set never mounts on the first
 * open (the dispatcher gives up after its retries); a name listed under the
 * wrong host loads the wrong chunk. This test derives each host's modal names
 * from the source and holds the sets to them.
 */
const webRoot = fileURLToPath(new URL('../../', import.meta.url));
const modalsRoot = join(webRoot, 'src/modals');

const HOSTS: Record<string, string> = {
    'AppModals.tsx': 'APP_MODALS',
    'ComposeModals.tsx': 'COMPOSE_MODALS',
    'WalletModals.tsx': 'WALLET_STACK_MODALS',
};

function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.tsx?$/.test(path) ? [path] : [];
    });
}

/** The `name` each modal under `src/modals/<dir>/` registers with `useSingletonModal`. */
function modalNamesIn(directory: string): string[] {
    return sourceFiles(join(modalsRoot, directory)).flatMap((path) => {
        const source = readFileSync(path, 'utf8');
        if (!source.includes('useSingletonModal(')) return [];
        return [...source.matchAll(/\bname: '([a-z0-9-]+)'/g)].map((match) => match[1]);
    });
}

/** The modal directories a host renders: components imported from `#/modals/<dir>/` and given a `ref`. */
function hostedModalNames(host: string): string[] {
    const source = readFileSync(join(modalsRoot, host), 'utf8');
    const rendered = new Set([...source.matchAll(/<(\w+) ref=\{/g)].map((match) => match[1]));
    const directories = [...source.matchAll(/import \{ (\w+) \} from '#\/modals\/([\w-]+)\/(?!refs\.js)/g)]
        .filter((match) => rendered.has(match[1]))
        .map((match) => match[2]);
    return directories.flatMap(modalNamesIn).sort();
}

function gatedModalNames(setName: string): string[] {
    const source = readFileSync(join(webRoot, 'src/controllers/dispatchModalEvent.ts'), 'utf8');
    const match = source.match(new RegExp(`const ${setName}[^=]*= new Set<[^>]+>\\(\\[([^\\]]*)\\]`));
    if (!match) throw new Error(`${setName} not found in dispatchModalEvent.ts`);
    return [...match[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]).sort();
}

describe('deferred modal host gates', () => {
    it.each(Object.entries(HOSTS))('%s matches %s in dispatchModalEvent.ts', (host, setName) => {
        const hosted = hostedModalNames(host);
        expect(hosted.length).toBeGreaterThan(0);
        expect(gatedModalNames(setName)).toEqual(hosted);
    });

    it('lists every deferred modal under exactly one host', () => {
        const all = Object.values(HOSTS).flatMap(gatedModalNames);
        expect(new Set(all).size).toBe(all.length);
    });
});
