import { runInNewContext } from 'node:vm';

import { type ChatPreferences, DEFAULT_CHAT_PREFERENCES } from '@dimensiondev/utils/chatPreferences';
import { describe, expect, it } from 'vitest';

import { applyChatAppearance, CHAT_APPEARANCE_INIT_SCRIPT } from '#/lib/chatAppearance.js';

function createRoot() {
    const attributes = new Map<string, string>();
    const vars = new Map<string, string>();
    const root = {
        setAttribute: (name: string, value: string) => {
            attributes.set(name, value);
        },
        removeAttribute: (name: string) => {
            attributes.delete(name);
        },
        style: {
            setProperty: (name: string, value: string) => {
                vars.set(name, value);
            },
            removeProperty: (name: string) => {
                vars.delete(name);
            },
        },
    };
    return { root: root as unknown as HTMLElement, attributes, vars };
}

function runInitScript(raw: string | null) {
    const { root, attributes, vars } = createRoot();
    runInNewContext(CHAT_APPEARANCE_INIT_SCRIPT, {
        document: { documentElement: root },
        localStorage: { getItem: () => raw },
    });
    return { attributes, vars };
}

describe('applyChatAppearance', () => {
    it('leaves the shipped chat unmarked', () => {
        const { root, attributes, vars } = createRoot();
        applyChatAppearance(DEFAULT_CHAT_PREFERENCES, root);
        expect(attributes.size).toBe(0);
        expect(vars.size).toBe(0);
    });

    it('marks only the choices that differ, and keeps a system reply face when the interface is not', () => {
        const { root, attributes, vars } = createRoot();
        applyChatAppearance(
            {
                ...DEFAULT_CHAT_PREFERENCES,
                interfaceFont: 'serif',
                responseFont: 'system',
                transcriptTextSize: 'large',
                motion: 'reduce',
                transcriptWidth: 'narrow',
                codeFont: 'JetBrains Mono',
                codeFontSize: '14',
            },
            root,
        );

        expect(Object.fromEntries(attributes)).toEqual({
            'data-chat-interface-font': 'serif',
            'data-chat-response-font': 'system',
            'data-chat-text': 'large',
            'data-chat-motion': 'reduce',
            'data-chat-width': 'narrow',
            'data-chat-code-size': '14',
            'data-chat-code-font': 'custom',
        });
        expect(vars.get('--chat-code-font')).toBe(
            '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        );
    });

    it('clears a code font that was set earlier', () => {
        const { root, attributes, vars } = createRoot();
        applyChatAppearance({ ...DEFAULT_CHAT_PREFERENCES, codeFont: 'Menlo' }, root);
        applyChatAppearance(DEFAULT_CHAT_PREFERENCES, root);
        expect(attributes.has('data-chat-code-font')).toBe(false);
        expect(vars.has('--chat-code-font')).toBe(false);
    });
});

describe('CHAT_APPEARANCE_INIT_SCRIPT', () => {
    it('paints the same attributes as applyChatAppearance before hydration', () => {
        const prefs: ChatPreferences = {
            ...DEFAULT_CHAT_PREFERENCES,
            interfaceFont: 'inter',
            responseFont: 'serif',
            transcriptTextSize: 'small',
            motion: 'full',
            transcriptWidth: 'wide',
            codeFont: 'Source Code Pro',
            codeFontSize: '16',
        };
        const painted = runInitScript(JSON.stringify(prefs));
        const applied = createRoot();
        applyChatAppearance(prefs, applied.root);

        expect(Object.fromEntries(painted.attributes)).toEqual(Object.fromEntries(applied.attributes));
        expect(Object.fromEntries(painted.vars)).toEqual(Object.fromEntries(applied.vars));
    });

    it('ignores a missing or hostile payload', () => {
        expect(runInitScript(null).attributes.size).toBe(0);
        expect(runInitScript('not json').attributes.size).toBe(0);
        const hostile = runInitScript(JSON.stringify({ codeFont: 'Mono"; color: red', interfaceFont: 'serif' }));
        expect(hostile.attributes.get('data-chat-interface-font')).toBe('serif');
        expect(hostile.attributes.has('data-chat-code-font')).toBe(false);
        expect(hostile.vars.size).toBe(0);
    });
});
