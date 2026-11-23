import { describe, expect, it } from 'vitest';

import { telemetryEventNames, validateTelemetryDictionary } from '@dimensiondev/telemetry-dictionary';

import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

// The dictionary (packages/telemetry-dictionary) mirrors the app enums; after
// changing an enum, re-run `pnpm --filter @dimensiondev/telemetry-dictionary extract`
// and commit the regenerated dictionary with the enum change.

describe('telemetry event dictionary', () => {
    it('breaks no dictionary-wide rule (uniqueness, charset, GA4 length limit)', () => {
        expect(validateTelemetryDictionary()).toEqual([]);
    });

    it('keeps the WalletTelemetryEventId enum and the dictionary in sync', () => {
        const walletEnumNames = new Set<string>(Object.values(WalletTelemetryEventId));
        const dictionaryWallet = new Set(telemetryEventNames('wallet'));

        expect([...walletEnumNames].filter((name) => !dictionaryWallet.has(name))).toEqual([]);
        expect([...dictionaryWallet].filter((name) => !walletEnumNames.has(name))).toEqual([]);
    });
});
