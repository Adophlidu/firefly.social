import { describe, expect, it } from 'vitest';

import {
    hasOpenUiBlock,
    isOpenUiReply,
    openUiCallsComponent,
    splitOpenUiBlocks,
    stripOpenUiBlocks,
} from '#/openui/splitOpenUiBlocks.js';

const PROGRAM = 'root = Box([t, c], "center")\nt = Title("78 天", "2xl")\nc = Caption("约 2 个月 17 天")';

function fence(program: string): string {
    return `\`\`\`openui-lang\n${program}\n\`\`\``;
}

function shape(source: string, streaming = false) {
    return splitOpenUiBlocks(source, streaming).map((segment) =>
        segment.type === 'openui'
            ? ['openui', segment.program.trim(), segment.closed]
            : ['markdown', segment.text.trim()],
    );
}

describe('splitOpenUiBlocks', () => {
    it('returns prose alone when there is no program', () => {
        expect(shape('Just **markdown**.')).toEqual([['markdown', 'Just **markdown**.']]);
        expect(hasOpenUiBlock('Just **markdown**.')).toBe(false);
    });

    it('puts a program between the paragraphs around it', () => {
        expect(shape(`Before.\n\n${fence(PROGRAM)}\n\nAfter.`)).toEqual([
            ['markdown', 'Before.'],
            ['openui', PROGRAM, true],
            ['markdown', 'After.'],
        ]);
    });

    it('keeps two programs apart', () => {
        const second = 'root = Box([t])\nt = Title("second")';
        expect(shape(`A\n\n${fence(PROGRAM)}\n\nB\n\n${fence(second)}`)).toEqual([
            ['markdown', 'A'],
            ['openui', PROGRAM, true],
            ['markdown', 'B'],
            ['openui', second, true],
        ]);
    });

    it('leaves other code fences, and a program quoted inside one, as prose', () => {
        const quoted = `\`\`\`\`md\n${fence(PROGRAM)}\n\`\`\`\``;
        expect(shape(`\`\`\`ts\nconst a = 1;\n\`\`\`\n\n${quoted}`)).toHaveLength(1);
    });

    it('renders an unclosed program while it streams', () => {
        expect(shape('Before.\n\n```openui-lang\nroot = Box([t])\nt = Title("7', true)).toEqual([
            ['markdown', 'Before.'],
            ['openui', 'root = Box([t])\nt = Title("7', false],
        ]);
    });

    it('holds back a half-typed opening fence while streaming', () => {
        expect(shape('Before.\n\n```', true)).toEqual([['markdown', 'Before.']]);
        expect(shape('Before.\n\n```openui-', true)).toEqual([['markdown', 'Before.']]);
        expect(shape('Before.\n\n```openui-lang', true)).toEqual([['markdown', 'Before.']]);
        // Any other language is an ordinary code block and shows at once.
        expect(shape('Before.\n\n```ts', true)).toEqual([['markdown', 'Before.\n\n```ts']]);
    });

    it('gives each segment a key that survives the next chunk', () => {
        const partial = splitOpenUiBlocks('Before.\n\n```openui-lang\nroot = Box([t])', true);
        const complete = splitOpenUiBlocks(`Before.\n\n${fence('root = Box([t])\nt = Title("x")')}\n\nAfter.`);
        expect(complete.slice(0, 2).map((segment) => segment.key)).toEqual(partial.map((segment) => segment.key));
    });
});

describe('stripOpenUiBlocks', () => {
    it('drops programs from copy text', () => {
        expect(stripOpenUiBlocks(`Before.\n\n${fence(PROGRAM)}\n\nAfter.`)).toBe('Before.\n\nAfter.');
    });
});

describe('openUiCallsComponent', () => {
    const reply = `Ready.\n\n${fence('root = Box([p])\np = SandboxPreview("https://a.vercel.run/", "html")')}`;

    it('finds a component called inside a program', () => {
        expect(openUiCallsComponent(reply, 'SandboxPreview')).toBe(true);
        expect(openUiCallsComponent(reply, 'TokenCard')).toBe(false);
    });

    it('ignores the name in prose', () => {
        expect(openUiCallsComponent('Call SandboxPreview(url) to show it.', 'SandboxPreview')).toBe(false);
    });
});

describe('fences the splitter must agree with markdown on', () => {
    it('does not end an outer fence on a line indented as code', () => {
        const source = `\`\`\`md\nexample:\n    \`\`\`\nstill inside\n\`\`\`\n\n${fence(PROGRAM)}`;
        expect(shape(source).at(-1)).toEqual(['openui', PROGRAM, true]);
    });
});

describe('isOpenUiReply', () => {
    it('is true for a reply with a program, false for plain markdown and other fences', () => {
        expect(isOpenUiReply(`A\n\n${fence(PROGRAM)}`)).toBe(true);
        expect(isOpenUiReply('A\n\n```ts\nconst a = 1;\n```')).toBe(false);
    });

    it('claims a streaming reply as soon as its last line is growing into the opening fence', () => {
        expect(isOpenUiReply('A\n\n```o', true)).toBe(true);
        expect(isOpenUiReply('A\n\n```openui-la', true)).toBe(true);
        // Not yet distinguishable from any other code block, and never once settled.
        expect(isOpenUiReply('A\n\n```', true)).toBe(false);
        expect(isOpenUiReply('A\n\n```ts', true)).toBe(false);
        expect(isOpenUiReply('A\n\n```openui-la', false)).toBe(false);
    });
});

describe('stripOpenUiBlocks on a reply without a program', () => {
    it('returns the text untouched, indentation included', () => {
        const text = '  Hello\n\n  world  \n';
        expect(stripOpenUiBlocks(text)).toBe(text);
    });
});
