import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { join, relative } from 'path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// A button whose only content is an icon has no accessible name unless the caller passes one, so screen readers
// announce it as "button". IconButton requires `label`; this catches bare <button> and ClickableButton (#12793).
const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const SCAN_ROOTS = ['apps', 'packages'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.next', '.turbo', 'tests', 'test']);
const BUTTON_TAG = /^(button|ClickableButton)$/;
const ICON_TAG = /(Icon|Image|Avatar|Logo)$|^(img|svg)$/;
const NAME_ATTRIBUTES = new Set(['aria-label', 'aria-labelledby', 'title']);
// "Don't" specimens in the UI catalog show the mistake on purpose.
const ALLOWED = new Set(['apps/ui/src/components/catalog/guidelines/IconButtonSpecimens.tsx']);
const SOURCE_SCAN_TIMEOUT = 30_000;

function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
        if (SKIP_DIRS.has(entry)) return [];
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return path.endsWith('.tsx') ? [path] : [];
    });
}

function isIconOnly(children: ts.NodeArray<ts.JsxChild>) {
    const content = children.filter((child) => !(ts.isJsxText(child) && !child.text.trim()));
    return (
        content.length > 0 &&
        content.every((child) => {
            if (ts.isJsxSelfClosingElement(child)) return ICON_TAG.test(child.tagName.getText());
            if (ts.isJsxElement(child)) return child.openingElement.tagName.getText() === 'svg';
            return false;
        })
    );
}

function unnamedIconButtons(path: string, source: string): string[] {
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found: string[] = [];
    const visit = (node: ts.Node) => {
        if (ts.isJsxElement(node) && BUTTON_TAG.test(node.openingElement.tagName.getText())) {
            const named = node.openingElement.attributes.properties.some(
                (attribute) =>
                    ts.isJsxSpreadAttribute(attribute) ||
                    (ts.isJsxAttribute(attribute) && NAME_ATTRIBUTES.has(attribute.name.getText())),
            );
            if (!named && isIconOnly(node.children)) {
                const { line } = file.getLineAndCharacterOfPosition(node.getStart());
                found.push(`${relative(repoRoot, path)}:${line + 1}`);
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(file);
    return found;
}

describe('icon-only buttons', () => {
    it(
        'have an accessible name',
        () => {
            const offenders = SCAN_ROOTS.flatMap((root) =>
                readdirSync(join(repoRoot, root)).flatMap((project) => {
                    const src = join(repoRoot, root, project, 'src');
                    try {
                        if (!statSync(src).isDirectory()) return [];
                    } catch {
                        return [];
                    }
                    return sourceFiles(src);
                }),
            )
                .filter((path) => !ALLOWED.has(relative(repoRoot, path)))
                .flatMap((path) => {
                    const source = readFileSync(path, 'utf8');
                    return /button/i.test(source) ? unnamedIconButtons(path, source) : [];
                });

            expect(offenders).toEqual([]);
        },
        SOURCE_SCAN_TIMEOUT,
    );
});
