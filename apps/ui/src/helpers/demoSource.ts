import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { DemoUsage } from '#/catalog/types.js';

interface ImportDecl {
    source: string;
    defaultName?: string;
    /** Named specifiers as written, e.g. `type InputProps` or `a as b`. */
    named: string[];
}

interface Chunk {
    name?: string;
    text: string;
}

/** `next build` runs in apps/ui; a monorepo-root run (tests, scripts) finds it one level down. */
function resolveCatalogRoot() {
    const local = path.join(process.cwd(), 'src/components/catalog');
    return existsSync(local) ? local : path.join(process.cwd(), 'apps/ui/src/components/catalog');
}

function parseImports(source: string) {
    const imports: ImportDecl[] = [];
    const rest = source.replace(
        /^import\s+([^;]*?)\s+from\s+'([^']+)';?[ \t]*\n?/gm,
        (_match, clause: string, from) => {
            const decl: ImportDecl = { source: from as string, named: [] };
            const braces = /\{([\s\S]*)\}/.exec(clause);
            if (braces) {
                decl.named = braces[1]
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
            }
            const head = clause
                .replace(/\{[\s\S]*\}/, '')
                .replace(/,\s*$/, '')
                .trim();
            if (head && !head.startsWith('*')) decl.defaultName = head;
            imports.push(decl);
            return '';
        },
    );
    return { imports, rest };
}

const COMMENT_START = /^(\/\*\*|\/\*|\/\/| \*)/;
const DECL_NAME = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:const|let|function|class|interface|type|enum)\s+(\w+)/;

/** Splits formatted top-level code into declarations. Relies on prettier's layout: closers at column 0. */
function splitChunks(code: string, file: string): Chunk[] {
    const lines = code.split('\n');
    const chunks: Chunk[] = [];
    let index = 0;
    let pending: string[] = [];

    while (index < lines.length) {
        const line = lines[index];
        if (!line.trim()) {
            pending = [];
            index += 1;
            continue;
        }
        if (COMMENT_START.test(line)) {
            pending.push(line);
            index += 1;
            continue;
        }
        if (/^\s/.test(line)) {
            throw new Error(`demoSource: unexpected indented line in ${file}: "${line.trim()}"`);
        }

        const start = index;
        const opens = /[{([]$|=>$|=$/.test(line.trimEnd());
        if (opens) {
            index += 1;

            while (index < lines.length && !/^[})\]]/.test(lines[index])) index += 1;

            if (index >= lines.length) throw new Error(`demoSource: unterminated declaration in ${file}: "${line}"`);
        }
        const text = [...pending, ...lines.slice(start, index + 1)].join('\n');
        chunks.push({ name: DECL_NAME.exec(line)?.[1], text });
        pending = [];
        index += 1;
    }

    return chunks;
}

function mentions(code: string, name: string) {
    return new RegExp(`(?<![\\w$.])${name}(?![\\w$])`).test(code);
}

function specifierLocalName(specifier: string) {
    const withoutType = specifier.replace(/^type\s+/, '');
    return withoutType
        .split(/\s+as\s+/)
        .pop()!
        .trim();
}

/**
 * Extracts the named demo exports from a demo file, plus the same-file helpers they call and the
 * non-local imports they use, as a copy-pasteable snippet. Throws when a name is missing so a
 * renamed demo fails the build instead of showing stale code.
 */
export function extractDemoSource(source: string, exportNames: string[], file: string): string {
    const withoutDirective = source.replace(/^'use client';\s*/, '');
    const { imports, rest } = parseImports(withoutDirective);
    const chunks = splitChunks(rest, file);

    const selected = new Set<number>();
    for (const name of exportNames) {
        const at = chunks.findIndex((chunk) => chunk.name === name);
        if (at < 0) throw new Error(`demoSource: ${file} has no top-level declaration named "${name}"`);
        selected.add(at);
    }

    let grew = true;
    while (grew) {
        grew = false;
        const code = [...selected].map((at) => chunks[at].text).join('\n');
        for (const [at, chunk] of chunks.entries()) {
            if (selected.has(at) || !chunk.name || !mentions(code, chunk.name)) continue;
            selected.add(at);
            grew = true;
        }
    }

    const body = chunks
        .filter((_chunk, at) => selected.has(at))
        .map((chunk) => chunk.text.replace(/^export\s+(?:default\s+)?/gm, ''))
        .join('\n\n');

    const importLines: string[] = [];
    for (const decl of imports) {
        if (decl.source.startsWith('#/') || decl.source.startsWith('.')) continue;
        const named = decl.named.filter((specifier) => mentions(body, specifierLocalName(specifier)));
        const defaultName = decl.defaultName && mentions(body, decl.defaultName) ? decl.defaultName : undefined;
        if (!named.length && !defaultName) continue;
        const parts = [defaultName, named.length ? `{ ${named.join(', ')} }` : undefined].filter(Boolean);
        importLines.push(`import ${parts.join(', ')} from '${decl.source}';`);
    }

    return `${importLines.length ? `${importLines.join('\n')}\n\n` : ''}${body}\n`;
}

const cache = new Map<string, Promise<string>>();

/** Resolves an example's `usage` to its snippet: a string passes through, a demo reference is read from disk. */
export function resolveUsage(usage: string | DemoUsage): Promise<string> {
    if (typeof usage === 'string') return Promise.resolve(usage);

    const key = `${usage.file}#${usage.exports.join(',')}`;
    let hit = cache.get(key);
    if (!hit) {
        hit = readFile(path.join(resolveCatalogRoot(), usage.file), 'utf8').then((source) =>
            extractDemoSource(source, usage.exports, usage.file),
        );
        cache.set(key, hit);
    }
    return hit;
}
