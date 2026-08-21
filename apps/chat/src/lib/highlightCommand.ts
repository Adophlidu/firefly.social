import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import scss from 'highlight.js/lib/languages/scss';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

import type { BashHighlightLanguage } from '#/lib/parseBashResult.js';

// xml before markdown (inline HTML is a subLanguage). css before scss.
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('scss', scss);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('json', json);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('go', go);
hljs.registerLanguage('sql', sql);

export type HighlightNode =
    | { readonly type: 'text'; readonly value: string }
    | { readonly type: 'span'; readonly className: string; readonly children: readonly HighlightNode[] };

function escapeHtml(text: string): string {
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function decodeEntities(text: string): string {
    return text
        .replaceAll('&lt;', '<')
        .replaceAll('&gt;', '>')
        .replaceAll('&quot;', '"')
        .replaceAll('&#x27;', "'")
        .replaceAll('&apos;', "'")
        .replaceAll('&amp;', '&');
}

function isHljsClass(className: string): boolean {
    return className.split(/\s+/).some((token) => token.startsWith('hljs'));
}

/** Turns highlight.js HTML into a React-safe tree (only `hljs-*` spans and text). */
export function parseHighlightedHtml(html: string): HighlightNode[] {
    let index = 0;

    function parseChildren(): HighlightNode[] {
        const children: HighlightNode[] = [];

        while (index < html.length) {
            if (html.startsWith('</span>', index)) {
                index += 7;
                return children;
            }

            if (html.startsWith('<span class="', index)) {
                const classStart = index + 13;
                const classEnd = html.indexOf('"', classStart);
                if (classEnd === -1) break;

                const className = html.slice(classStart, classEnd);
                const openEnd = html.indexOf('>', classEnd);
                if (openEnd === -1) break;

                index = openEnd + 1;
                const nested = parseChildren();
                if (isHljsClass(className)) {
                    children.push({ type: 'span', className, children: nested });
                } else {
                    children.push(...nested);
                }
                continue;
            }

            const nextTag = html.indexOf('<', index);
            const end = nextTag === -1 ? html.length : nextTag;
            if (end > index) {
                children.push({ type: 'text', value: decodeEntities(html.slice(index, end)) });
                index = end;
                continue;
            }

            children.push({ type: 'text', value: '<' });
            index += 1;
        }

        return children;
    }

    return parseChildren();
}

function canHighlight(language: string): boolean {
    return language !== 'plaintext' && Boolean(hljs.getLanguage(language));
}

/**
 * highlight.js HTML for source in `language`. The highlighter escapes the
 * source, so the result is safe to parse into React nodes.
 */
export function highlightSource(source: string, language: string): string {
    if (!canHighlight(language)) return escapeHtml(source);

    try {
        return hljs.highlight(source, { language, ignoreIllegals: true }).value;
    } catch {
        return escapeHtml(source);
    }
}

export function highlightSourceTree(source: string, language: string): HighlightNode[] {
    if (source === '') return [];
    if (!canHighlight(language)) return [{ type: 'text', value: source }];
    return parseHighlightedHtml(highlightSource(source, language));
}

/**
 * Splits a highlighted tree on `\n` so each visual line can be wrapped (diff
 * gutters, add/delete backgrounds) without breaking nested `hljs-*` spans.
 */
export function splitHighlightNodesByLine(nodes: readonly HighlightNode[]): HighlightNode[][] {
    const lines: HighlightNode[][] = [[]];

    function push(node: HighlightNode): void {
        lines[lines.length - 1]?.push(node);
    }

    for (const node of nodes) {
        if (node.type === 'text') {
            const parts = node.value.split('\n');
            for (let index = 0; index < parts.length; index += 1) {
                if (index > 0) lines.push([]);
                const part = parts[index];
                if (part) push({ type: 'text', value: part });
            }

            continue;
        }

        const childLines = splitHighlightNodesByLine(node.children);
        for (let index = 0; index < childLines.length; index += 1) {
            if (index > 0) lines.push([]);
            const childLine = childLines[index];
            if (!childLine || childLine.length === 0) continue;
            push({ type: 'span', className: node.className, children: childLine });
        }
    }

    return lines;
}

export function highlightSourceLines(source: string, language: string): HighlightNode[][] {
    if (source === '') return [];
    return splitHighlightNodesByLine(highlightSourceTree(source, language));
}

export function highlightCommand(command: string, language: BashHighlightLanguage): string {
    return highlightSource(command, language);
}

export function highlightCommandTree(command: string, language: BashHighlightLanguage): HighlightNode[] {
    return highlightSourceTree(command, language);
}
