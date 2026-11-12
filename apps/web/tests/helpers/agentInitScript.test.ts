/**
 * @vitest-environment jsdom
 */
import { createHash } from 'node:crypto';

import { afterEach, describe, expect, test } from 'vitest';

import { AGENT_INIT_SCRIPT, AGENT_INIT_SCRIPT_CSP_HASH } from '#/helpers/agentInitScript.js';

function runInitScript() {
    // eslint-disable-next-line no-new-func -- evaluate the same string the layout inlines
    new Function(AGENT_INIT_SCRIPT)();
}

describe('AGENT_INIT_SCRIPT', () => {
    afterEach(() => {
        delete document.documentElement.dataset.agent;
        Reflect.deleteProperty(window, 'dataLayer');
        window.history.replaceState({}, '', '/');
    });

    test('marks html and seeds dataLayer when agent=firefly_app', () => {
        window.history.replaceState({}, '', '/?agent=firefly_app');
        runInitScript();
        expect(document.documentElement.dataset.agent).toBe('firefly_app');
        expect(window.dataLayer).toEqual([['set', { agent: 'firefly_app' }]]);
    });

    test('leaves the document unmarked for browser visits', () => {
        window.history.replaceState({}, '', '/');
        runInitScript();
        expect(document.documentElement.dataset.agent).toBeUndefined();
        expect(window.dataLayer).toBeUndefined();
    });

    test('matches the CSP hash the proxy serves', () => {
        const digest = createHash('sha256').update(AGENT_INIT_SCRIPT).digest('base64');
        expect(AGENT_INIT_SCRIPT_CSP_HASH).toBe(`'sha256-${digest}'`);
    });
});
