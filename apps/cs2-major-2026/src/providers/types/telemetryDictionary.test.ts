import { telemetryEventNames, validateTelemetryDictionary } from '@dimensiondev/telemetry-dictionary';
import { describe, expect, it } from 'vitest';

import { EventId } from '#/providers/types/Telemetry.js';

// The dictionary (packages/telemetry-dictionary) mirrors the app enums; after
// changing an enum, re-run `pnpm --filter @dimensiondev/telemetry-dictionary extract`
// and commit the regenerated dictionary with the enum change.

describe('telemetry event dictionary', () => {
    it('breaks no dictionary-wide rule (uniqueness, charset, GA4 length limit)', () => {
        expect(validateTelemetryDictionary()).toEqual([]);
    });

    it('keeps the cs2 EventId enum and the dictionary in sync', () => {
        const enumNames = new Set<string>(Object.values(EventId));
        const dictionaryCs2 = new Set(telemetryEventNames('cs2-major-2026'));

        expect([...enumNames].filter((name) => !dictionaryCs2.has(name))).toEqual([]);
        expect([...dictionaryCs2].filter((name) => !enumNames.has(name))).toEqual([]);
    });
});
