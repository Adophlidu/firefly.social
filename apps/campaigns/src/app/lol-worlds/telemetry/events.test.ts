import { telemetryEventNames, validateTelemetryDictionary } from '@dimensiondev/telemetry-dictionary';
import { describe, expect, it } from 'vitest';

import { EventId } from '#/app/lol-worlds/telemetry/events.js';

// The dictionary (packages/telemetry-dictionary) mirrors the app enums; after
// changing an enum, re-run `pnpm --filter @dimensiondev/telemetry-dictionary extract`
// and commit the regenerated dictionary with the enum change.

describe('telemetry event dictionary', () => {
    it('breaks no dictionary-wide rule (uniqueness, charset, GA4 length limit)', () => {
        expect(validateTelemetryDictionary()).toEqual([]);
    });

    it('keeps the lol EventId enum and the dictionary in sync', () => {
        const enumNames = new Set<string>(Object.values(EventId));
        const dictionaryLol = new Set(telemetryEventNames('lol-worlds-2026'));

        expect([...enumNames].filter((name) => !dictionaryLol.has(name))).toEqual([]);
        expect([...dictionaryLol].filter((name) => !enumNames.has(name))).toEqual([]);
    });
});
