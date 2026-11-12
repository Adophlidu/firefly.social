/**
 * @vitest-environment jsdom
 */
import { Agent } from '@dimensiondev/enums';
import { afterEach, describe, expect, test } from 'vitest';

import { syncGaAgentDimension } from '#/providers/telemetry/syncGaAgentDimension.js';

function readEntries() {
    return (window.dataLayer ?? []) as unknown[];
}

describe('syncGaAgentDimension', () => {
    afterEach(() => {
        Reflect.deleteProperty(window, 'dataLayer');
    });

    test('queues a gtag set command as an arguments object', () => {
        syncGaAgentDimension(Agent.FireflyApp);

        const [entry] = readEntries();
        expect(Object.prototype.toString.call(entry)).toBe('[object Arguments]');
        expect(Array.from(entry as ArrayLike<unknown>)).toEqual(['set', { agent: Agent.FireflyApp }]);
    });

    test('falls back to browser and appends to an existing dataLayer', () => {
        window.dataLayer = [{ event: 'existing' }];
        syncGaAgentDimension(null);

        const entries = readEntries();
        expect(entries).toHaveLength(2);
        expect(Array.from(entries[1] as ArrayLike<unknown>)).toEqual(['set', { agent: Agent.Browser }]);
    });
});
