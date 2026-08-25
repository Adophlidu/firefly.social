import { describe, expect, it } from 'vitest';

import { fileHighlightLanguage, parseFileWrite, previousFileContent } from '#/parseFileWrite.js';

describe('fileHighlightLanguage', () => {
    it('maps common extensions to highlight.js languages', () => {
        expect(fileHighlightLanguage('report.md')).toBe('markdown');
        expect(fileHighlightLanguage('/workspace/src/app.tsx')).toBe('typescript');
        expect(fileHighlightLanguage('lib/foo.js')).toBe('javascript');
        expect(fileHighlightLanguage('notes.markdown')).toBe('markdown');
        expect(fileHighlightLanguage('package.json')).toBe('json');
        expect(fileHighlightLanguage('styles.css')).toBe('css');
        expect(fileHighlightLanguage('unknown.bin')).toBe('plaintext');
        expect(fileHighlightLanguage('Makefile')).toBe('plaintext');
    });
});

describe('parseFileWrite', () => {
    it('returns null without a path or body', () => {
        expect(parseFileWrite(undefined, undefined)).toBeNull();
        expect(parseFileWrite({ filePath: 'a.ts' }, { existed: false, path: 'a.ts' })).toBeNull();
        expect(parseFileWrite({ content: 'hello' }, {})).toBeNull();
    });

    it('treats a newly created file as additions of the written content', () => {
        expect(
            parseFileWrite(
                { filePath: '/workspace/sujiyan_activity_report.md', content: '# Title\n\nHello' },
                { existed: false, path: '/workspace/sujiyan_activity_report.md' },
            ),
        ).toEqual({
            title: 'sujiyan_activity_report.md',
            path: '/workspace/sujiyan_activity_report.md',
            language: 'markdown',
            reason: null,
            lines: [
                { kind: 'add', text: '# Title' },
                { kind: 'add', text: '' },
                { kind: 'add', text: 'Hello' },
            ],
        });
    });

    it('omits the body when an update has no patch and no previous content', () => {
        expect(
            parseFileWrite({ filePath: 'a.ts', content: 'const x = 1;\n' }, { existed: true, path: 'a.ts' }),
        ).toBeNull();
    });

    it('diffs an update against the previous version and keeps only changed lines', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.ts', content: 'keep\nnew\nkeep2\n' },
                { existed: true, path: 'a.ts' },
                'keep\nold\nkeep2\n',
            ),
        ).toMatchObject({
            title: 'a.ts',
            lines: [
                { kind: 'delete', text: 'old' },
                { kind: 'add', text: 'new' },
            ],
        });
    });

    it('inserts a gap between disconnected change hunks', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.ts', content: 'a\nX\nc\nY\ne' },
                { existed: true, path: 'a.ts' },
                'a\nb\nc\nd\ne',
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'b' },
                { kind: 'add', text: 'X' },
                { kind: 'gap', text: '···' },
                { kind: 'delete', text: 'd' },
                { kind: 'add', text: 'Y' },
            ],
        });
    });

    it('interleaves a replacement instead of dumping all deletes then all adds', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.html', content: 'one\ntwo\nthree\n' },
                { existed: true, path: 'a.html' },
                'ONE\nTWO\nTHREE\n',
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'ONE' },
                { kind: 'add', text: 'one' },
                { kind: 'delete', text: 'TWO' },
                { kind: 'add', text: 'two' },
                { kind: 'delete', text: 'THREE' },
                { kind: 'add', text: 'three' },
            ],
        });
    });

    it('uses indent-only lines as anchors so a rewrite does not become a whole-file replace', () => {
        expect(
            parseFileWrite(
                {
                    filePath: 'a.html',
                    content: [
                        '<!doctype html>',
                        '<html lang="zh-CN">',
                        '<head>',
                        '  <title>new</title>',
                        '</head>',
                        '<body>',
                        '  <h1>new title</h1>',
                        '</body>',
                        '</html>',
                    ].join('\n'),
                },
                { existed: true, path: 'a.html' },
                [
                    ' <!doctype html>',
                    ' <html lang="zh-CN">',
                    ' <head>',
                    '   <title>old</title>',
                    ' </head>',
                    ' <body>',
                    '   <h1>old title</h1>',
                    ' </body>',
                    ' </html>',
                ].join('\n'),
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: '   <title>old</title>' },
                { kind: 'add', text: '  <title>new</title>' },
                { kind: 'gap', text: '···' },
                { kind: 'delete', text: '   <h1>old title</h1>' },
                { kind: 'add', text: '  <h1>new title</h1>' },
            ],
        });
    });

    it('pairs similar replaced rows and leaves unmatched deletes grouped', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.ts', content: 'keep\nconst foo = 2;\nconst baz = 2;\nkeep2\n' },
                { existed: true, path: 'a.ts' },
                'keep\nconst foo = 1;\nbar\nconst baz = 1;\nkeep2\n',
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'const foo = 1;' },
                { kind: 'add', text: 'const foo = 2;' },
                { kind: 'delete', text: 'bar' },
                { kind: 'delete', text: 'const baz = 1;' },
                { kind: 'add', text: 'const baz = 2;' },
            ],
        });
    });

    it('parses a unified diff into add and delete lines, dropping unchanged context', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.ts' },
                {
                    path: 'a.ts',
                    existed: true,
                    patch: ['--- a/a.ts', '+++ b/a.ts', '@@ -1,2 +1,3 @@', ' keep', '-old', '+new', '+extra'].join(
                        '\n',
                    ),
                },
            ),
        ).toMatchObject({
            title: 'a.ts',
            language: 'typescript',
            lines: [
                { kind: 'delete', text: 'old' },
                { kind: 'add', text: 'new' },
                { kind: 'add', text: 'extra' },
            ],
        });
    });

    it('interleaves a unified-diff replacement hunk', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.ts' },
                {
                    path: 'a.ts',
                    existed: true,
                    patch: [
                        '--- a/a.ts',
                        '+++ b/a.ts',
                        '@@ -1,3 +1,3 @@',
                        '-one',
                        '-two',
                        '-three',
                        '+ONE',
                        '+TWO',
                        '+THREE',
                    ].join('\n'),
                },
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'one' },
                { kind: 'add', text: 'ONE' },
                { kind: 'delete', text: 'two' },
                { kind: 'add', text: 'TWO' },
                { kind: 'delete', text: 'three' },
                { kind: 'add', text: 'THREE' },
            ],
        });
    });

    it('keeps a model-supplied description as the reason', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.md', content: 'hi', description: 'Write the activity report' },
                { existed: false, path: 'a.md' },
            ),
        ).toMatchObject({
            title: 'a.md',
            reason: 'Write the activity report',
        });
    });

    it('renders content while the write is still running', () => {
        expect(parseFileWrite({ filePath: 'a.py', content: 'print(1)' }, undefined)).toMatchObject({
            title: 'a.py',
            language: 'python',
            lines: [{ kind: 'add', text: 'print(1)' }],
        });
    });

    it('diffs an in-flight rewrite against the previous version', () => {
        expect(parseFileWrite({ filePath: 'a.py', content: 'print(2)' }, undefined, 'print(1)')).toMatchObject({
            lines: [
                { kind: 'delete', text: 'print(1)' },
                { kind: 'add', text: 'print(2)' },
            ],
        });
    });
});

describe('previousFileContent', () => {
    it('returns the last write or read of the same path before the current part', () => {
        const messages = [
            {
                id: 'm1',
                parts: [
                    {
                        type: 'dynamic-tool',
                        toolName: 'write_file',
                        input: { filePath: 'a.ts', content: 'one' },
                        state: 'output-available',
                        output: { existed: false, path: 'a.ts' },
                    },
                ],
            },
            {
                id: 'm2',
                parts: [
                    {
                        type: 'dynamic-tool',
                        toolName: 'read_file',
                        input: { filePath: 'a.ts' },
                        state: 'output-available',
                        output: { path: 'a.ts', content: 'one\nplus' },
                    },
                    {
                        type: 'dynamic-tool',
                        toolName: 'write_file',
                        input: { filePath: 'a.ts', content: 'two' },
                        state: 'output-available',
                        output: { existed: true, path: 'a.ts' },
                    },
                ],
            },
        ];

        expect(previousFileContent(messages, 'm2', 1, 'a.ts')).toBe('one\nplus');
        expect(previousFileContent(messages, 'm2', 0, 'a.ts')).toBe('one');
    });

    it('strips read_file line numbers so the next write diffs the real body', () => {
        const messages = [
            {
                id: 'm1',
                parts: [
                    {
                        type: 'dynamic-tool',
                        toolName: 'read_file',
                        input: { filePath: 'a.ts' },
                        state: 'output-available',
                        output: { path: 'a.ts', content: '1:keep\n2:old\n3:keep2\n' },
                    },
                    {
                        type: 'dynamic-tool',
                        toolName: 'write_file',
                        input: { filePath: 'a.ts', content: 'keep\nnew\nkeep2\n' },
                        state: 'output-available',
                        output: { existed: true, path: 'a.ts' },
                    },
                ],
            },
        ];

        expect(previousFileContent(messages, 'm1', 1, 'a.ts')).toBe('keep\nold\nkeep2\n');
        expect(
            parseFileWrite(
                { filePath: 'a.ts', content: 'keep\nnew\nkeep2\n' },
                { existed: true, path: 'a.ts' },
                previousFileContent(messages, 'm1', 1, 'a.ts'),
            ),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'old' },
                { kind: 'add', text: 'new' },
            ],
        });
    });

    it('ignores a numbered tail read so a later write diffs against the last full write', () => {
        const previous = ['keep', 'old-js', 'keep2', '</html>'].join('\n');
        const next = ['keep', 'new-js', 'keep2', '</html>'].join('\n');
        const messages = [
            {
                id: 'm1',
                parts: [
                    {
                        type: 'dynamic-tool',
                        toolName: 'write_file',
                        input: { filePath: 'a.html', content: previous },
                        state: 'output-available',
                        output: { existed: false, path: 'a.html' },
                    },
                    {
                        type: 'dynamic-tool',
                        toolName: 'read_file',
                        input: { filePath: 'a.html', offset: 205 },
                        state: 'output-available',
                        output: {
                            path: 'a.html',
                            content: ['205:   old-js', '206: ', '207:</html>'].join('\n'),
                        },
                    },
                    {
                        type: 'dynamic-tool',
                        toolName: 'write_file',
                        input: { filePath: 'a.html', content: next },
                        state: 'output-available',
                        output: { existed: true, path: 'a.html' },
                    },
                ],
            },
        ];

        expect(previousFileContent(messages, 'm1', 2, 'a.html')).toBe(previous);
        expect(
            parseFileWrite({ filePath: 'a.html', content: next }, { existed: true, path: 'a.html' }, previous),
        ).toMatchObject({
            lines: [
                { kind: 'delete', text: 'old-js' },
                { kind: 'add', text: 'new-js' },
            ],
        });
    });

    it('does not treat a numbered tail snippet as the previous whole file', () => {
        expect(
            parseFileWrite(
                { filePath: 'a.html', content: '<!DOCTYPE html>\n<html>\n</html>\n' },
                { existed: true, path: 'a.html' },
                ['205:   old-js', '206: ', '207:</html>'].join('\n'),
            ),
        ).toBeNull();
    });
});
