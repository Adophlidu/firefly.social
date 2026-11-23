import { describe, expect, it } from 'vitest';

import { telemetryEventNames, validateTelemetryDictionary } from '@dimensiondev/telemetry-dictionary';

import { WALLET_TELEMETRY_EVENTS } from '#/providers/telemetry/walletTelemetryEvents.js';
import { EventId } from '#/providers/types/Telemetry.js';

// The dictionary (packages/telemetry-dictionary) mirrors the app enums; after
// changing an enum, re-run `pnpm --filter @dimensiondev/telemetry-dictionary extract`
// and commit the regenerated dictionary with the enum change.

describe('telemetry event dictionary', () => {
    it('breaks no dictionary-wide rule (uniqueness, charset, GA4 length limit)', () => {
        expect(validateTelemetryDictionary()).toEqual([]);
    });

    it('keeps the web EventId enum and the dictionary in sync', () => {
        const webEnumNames = new Set<string>(Object.values(EventId));
        const dictionaryWeb = new Set(telemetryEventNames('web'));

        expect([...webEnumNames].filter((name) => !dictionaryWeb.has(name))).toEqual([]);
        expect([...dictionaryWeb].filter((name) => !webEnumNames.has(name))).toEqual([]);
    });

    it('registers every wallet event on the web side (the wallet reaches GA4 through web)', () => {
        const dictionaryWallet = new Set(telemetryEventNames('wallet'));
        const webEnumNames = new Set<string>(Object.values(EventId));

        expect([...dictionaryWallet].filter((name) => !webEnumNames.has(name))).toEqual([]);
    });

    it('forwards exactly the wallet events through the iframe whitelist', () => {
        const dictionaryWallet = [...telemetryEventNames('wallet')].sort();

        expect(WALLET_TELEMETRY_EVENTS.map((event) => String(event)).sort()).toEqual(dictionaryWallet);
    });
});
