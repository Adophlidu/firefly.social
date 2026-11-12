/**
 * @vitest-environment jsdom
 */
import { Agent } from '@dimensiondev/enums';
import { afterEach, describe, expect, test } from 'vitest';

import { resolvePublicAgent } from '#/helpers/resolvePublicAgent.js';

describe('resolvePublicAgent', () => {
    afterEach(() => {
        delete document.documentElement.dataset.agent;
        window.history.replaceState({}, '', '/');
    });

    test('prefers the pre-paint html data-agent hint', () => {
        document.documentElement.dataset.agent = Agent.FireflyApp;
        window.history.replaceState({}, '', '/');
        expect(resolvePublicAgent()).toBe(Agent.FireflyApp);
    });

    test('reads ?agent when the dataset is empty', () => {
        window.history.replaceState({}, '', '/posts?agent=firefly_app');
        expect(resolvePublicAgent()).toBe(Agent.FireflyApp);
    });

    test('treats /frame paths as the native app', () => {
        window.history.replaceState({}, '', '/frame/compose');
        expect(resolvePublicAgent()).toBe(Agent.FireflyApp);
    });

    test('defaults to browser', () => {
        window.history.replaceState({}, '', '/');
        expect(resolvePublicAgent()).toBe(Agent.Browser);
    });
});
